import { useEffect, useState, useMemo } from 'react';
import PropTypes from 'prop-types';
import { getInstance } from '@module-federation/runtime';
import { FormattedMessage } from 'react-intl';
import { useStripes } from '../StripesContext';
import { useCallout } from '../CalloutContext';
import { ModulesContext, ModulesLoadingContext, useModules, modulesInitialState } from '../ModulesContext';
import { loadEntitlement } from './loadEntitlement';
import { logRemoteDependencyViolations } from './remoteDependencyValidation';

// class for carrying formatted callout error messages.
class RemoteModuleLoadingError extends Error {
  constructor(arg, options) {
    super(arg, options);
    this.options = options;
  }
}

/**
 * handleRemoteModuleError
 * @param {*} stripes
 * @param {*} errorMsg
 * logs error to stripes and throws the error.
 */
const handleRemoteModuleError = (stripes, errorMsg, sendMessage, calloutMessage) => {
  stripes.logger.log('core', errorMsg);
  // Leaving this as non-fatal for now.
  if (sendMessage) {
    sendMessage({ type: 'warning', message: calloutMessage });
  }
  // throw new Error(errorMsg);
};

/**
 * preloadModules
 * Loads each module code and sets up its getModule function.
 * Map the list of applications to a hash keyed by acts-as type (app, plugin,
 * settings, handler) where the value of each is an array of corresponding
 * applications.
 *
 * @param {object} stripes
 * @param {array} remotes
 * @returns {app: [], plugin: [], settings: [], handler: [], myprofile: []}
 */
export const preloadModules = async (stripes, remotes) => {
  const modules = Object.fromEntries(Object.keys(modulesInitialState).map(k => [k, []]));

  const loaderArray = [];
  remotes.forEach(remote => {
    const { name } = remote;
    loaderArray.push(getInstance().loadRemote(`${name}/MainEntry`));
  });

  const loadFailures = [];
  const remoteResults = await Promise.allSettled(loaderArray);
  remoteResults.forEach((r, i) => {
    if (r.status === 'fulfilled') {
      remotes[i].getModule = () => r.value.default;
    } else {
      loadFailures.push({ name: remotes[i].name, reason: r.reason });
      stripes.logger.log('core', `Error loading remote module '${remotes[i].name}' from ${remotes[i].location}: ${r.reason}`);
    }
  });

  if (loadFailures.length) {
    const errorMsg = loadFailures.map(f => `- ${f.name} : ${f.reason}`).join('\n');
    const calloutMessage = (
      <div>
        <FormattedMessage id="stripes-core.entitlementLoader.moduleError" />
        <ul>
          {loadFailures.map(f => (<li key={f.name}>{f.name}: {f.reason.message}</li>))}
        </ul>
      </div>
    );
    throw new RemoteModuleLoadingError(errorMsg, { calloutMessage });
  }

  // once the all the code for the modules are loaded, populate the `modules` structure based on `actsAs` keys.
  remotes.forEach((remote) => {
    const { actsAs } = remote;
    actsAs.forEach(type => modules[type].push({ ...remote }));
  });

  return modules;
};

/**
 * loadTranslations
 * return a promise that fetches translations for the given module,
 * dispatches setLocale, and then returns the translations.
 *
 * @param {object} stripes
 * @param {object} module info read from the registry
 *
 * @returns {Promise}
 */
const loadTranslations = async (stripes, module) => {
  // construct a fully-qualified URL to load.
  //
  // locale strings include a name plus optional region and numbering system.
  // we only care about the name and region. This strips off any numbering system
  // and converts from kebab-case (the IETF standard) to snake_case (which we
  // somehow adopted for our files in Lokalise).
  const locale = stripes.locale.split('-u-nu-')[0].replace('-', '_');
  const url = `${module.assetPath}/translations/${locale}.json`;
  const res = await fetch(url);
  if (res.ok) {
    const fetchedTranslations = await res.json();
    const tx = { ...stripes.okapi.translations, ...fetchedTranslations };
    stripes.setTranslations(tx);
    return tx;
  } else {
    throw new Error(`Could not load translations for ${module.name}; failed to find ${url}`);
  }
};

/**
 * loadIcons
 * Register remotely-hosted icons with stripes by dispatching addIcon
 * for each element of the module's icons array.
 *
 * @param {object} stripes
 * @param {object} module info read from the registry
 *
 * @returns {void}
 */
const loadIcons = (stripes, module) => {
  if (module.icons?.length) {
    module.icons.forEach(i => {
      const icon = {
        [i.name]: {
          src: `${module.assetPath}/icons/${i.name}.svg`,
          alt: i.title,
        }
      };
      stripes.addIcon(module.module, icon);
    });
  }
};

/**
 * loadModuleAssets
 * Load a module's icons, translations, and sounds.
 * @param {object} stripes
 * @param {object} module info read from the registry
 * @returns {} copy of the module, plus the key `displayName` containing its localized name
 */
export const loadModuleAssets = async (stripes, module) => {
  // register icons
  loadIcons(stripes, module);

  try {
    const tx = await loadTranslations(stripes, module);
    let newDisplayName;
    if (module.displayName) {
      if (typeof tx[module.displayName] === 'string') {
        newDisplayName = tx[module.displayName];
      } else {
        newDisplayName = tx[module.displayName][0].value;
      }
    }

    const adjustedModule = {
      ...module,
      displayName: module.displayName ?
        newDisplayName : module.module,
    };
    return adjustedModule;
  } catch (e) {
    stripes.logger.log('core', `Error loading assets for ${module.name}: ${e.message || e}`);
    throw new Error(`Error loading assets for ${module.name}: ${e.message || e}`);
  }
};

/**
 * loadAllModuleAssets
 * Loads icons, translations, and sounds for all modules. Inserts the correct 'displayName' for each module.
 * @param {props}
 * @returns Promise
 */
const loadAllModuleAssets = async (stripes, remotes) => {
  return Promise.allSettled(remotes.map((r) => loadModuleAssets(stripes, r)));
};

/**
 * Entitlement Loader
 * fetches/preloads all remote modules on mount.
 * Passes the dynamically loaded modules into the modules context.
 * @param {*} children
 */
const EntitlementLoader = ({ children }) => {
  const stripes = useStripes();
  const configModules = useModules();
  const callout = useCallout();
  const [remoteModules, setRemoteModules] = useState(modulesInitialState);
  // only loading if there is a registry to load from
  const [isLoading, setIsLoading] = useState(!!stripes.okapi?.discoveryUrl);

  // fetching data in useEffect onMount using an AbortController. The cleanup function will abort the first call if the component is unmounted
  // or useEffect re-fires as a result of strict mode.
  useEffect(() => {
    const { okapi } = stripes;
    const controller = new AbortController();
    const signal = controller.signal;
    if (okapi?.discoveryUrl) {
      // fetches the list of registered apps/metadata,
      // loads icons and translations, then module code,
      // ultimately stores the result in the modules state to pass down into the modules context.
      const fetchRegistry = async () => {
        let remotes;
        try {
          remotes = await loadEntitlement(okapi.discoveryUrl, signal);
        } catch (e) {
          // log the error and bail: if there are no remotes, we
          // certainly cannot map over them in loadAllModuleAssets
          handleRemoteModuleError(stripes, `Error fetching entitlement registry from ${okapi.discoveryUrl}: ${e}`);
          if (!signal.aborted) setIsLoading(false);
          return;
        }

        let cachedModules = modulesInitialState;
        const remotesWithLoadedAssets = [];
        const loadFailures = [];

        // if the signal is aborted, avoid all subsequent fetches, state updates...
        if (!signal.aborted) {
          void logRemoteDependencyViolations(signal, remotes);

          // load module assets (translations, icons)...
          const assetResults = await loadAllModuleAssets(stripes, remotes);
          assetResults.forEach((r, i) => {
            if (r.status === 'fulfilled') {
              remotesWithLoadedAssets.push(r.value);
            } else {
              loadFailures.push({ name: remotes[i].name, reason: r.reason });
            }
          });

          if (loadFailures.length) {
            const errorMsg = loadFailures.map(f => `- ${f.name}`).join('\n');
            const calloutMessage = (
              <div>
                <FormattedMessage id="stripes-core.entitlementLoader.assetError" />
                <ul>
                  {loadFailures.map(f => (<li key={f.name}>{f.name}</li>))}
                </ul>
              </div>
            );
            handleRemoteModuleError(stripes, `Error loading remote module assets (icons, translations, sounds):\n   ${errorMsg}`, callout?.sendCallout, calloutMessage);
          }

          const remotesToRegister = remotes.map(remote => ({
            name: remote.name, entry: remote.location
          }));

          // register the dynamically provided remotes with the module federation runtime.
          getInstance().registerRemotes(remotesToRegister);

          try {
            // load module code - this loads each module only once and up `getModule` so that it can be used sychronously.
            cachedModules = await preloadModules(stripes, remotesWithLoadedAssets);
          } catch (e) {
            handleRemoteModuleError(stripes, `Error preloading modules:\n${e.message || e}`, callout?.sendCallout, e.options?.calloutMessage || e.message || e);
          }

          setRemoteModules(cachedModules);
          setIsLoading(false);
        }
      };

      void fetchRegistry();
    }
    return () => {
      controller.abort();
    };
    // no, we don't want to refetch the registry if stripes changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const combinedModules = useMemo(() => {
    const baseModules = {};
    Object.keys(modulesInitialState).forEach(key => { baseModules[key] = [...configModules[key], ...remoteModules[key]]; });
    return baseModules;
  }, [configModules, remoteModules]);

  return (
    <ModulesLoadingContext.Provider value={isLoading}>
      <ModulesContext.Provider value={combinedModules}>
        {children}
      </ModulesContext.Provider>
    </ModulesLoadingContext.Provider>
  );
};

EntitlementLoader.propTypes = {
  children: PropTypes.oneOfType([
    PropTypes.arrayOf(PropTypes.node),
    PropTypes.node,
    PropTypes.func,
  ])
};

export default EntitlementLoader;

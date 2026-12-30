import { useMemo } from 'react';
import PropTypes from 'prop-types';
import { useIntl } from 'react-intl';

import {
  ModulesContext,
  modulesInitialState,
} from '../../ModulesContext';

/**
 * iterate over modulesInitialState and translate the modules names.
 * The keys in modulesInitialState are the different actsAs types. The outer
 * map iterates over those keys, plucking the corresponing values out of the
 * module data passed in as a prop. The inner map passes
 * each package in that list of types through `translateModule()`, adding the
 * `displayName` key to its translations.
 */
const translateModules = (originalModules, formatMessage) => {
  const translateModule = (module) => ({
    ...module,
    displayName: module.displayName ? formatMessage({ id: module.displayName }) : undefined,
  });

  return Object.fromEntries(
    Object.keys(modulesInitialState).map(k => [k, (originalModules[k] || []).map(translateModule)])
  );
};

// modules are loaded by <App>, above the IntlProvider, so they arrive
// untranslated; translating here, synchronously, means the first render
// already has real modules instead of an empty context.
const ModuleTranslator = ({ children, modules }) => {
  const { formatMessage } = useIntl();
  const translated = useMemo(() => translateModules(modules, formatMessage), [modules, formatMessage]);

  return (
    <ModulesContext.Provider value={translated}>
      {children}
    </ModulesContext.Provider>
  );
};

ModuleTranslator.propTypes = {
  children: PropTypes.node,
  modules: PropTypes.object,
};

export default ModuleTranslator;

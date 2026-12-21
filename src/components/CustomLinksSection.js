import { useEffect, useState } from 'react';
import { template, templateSettings } from 'lodash';
import { useQuery } from 'react-query';

import { Button } from '@folio/stripes-components';

import { useStripes } from '../StripesContext';
import useNamespace from './Namespace/useNamespace';
import useCurrentModule from './ModuleHierarchy/useModuleHierarchy';
import { useTenantPreferences } from '../hooks';
import { tenantCustomLinksSectionConfig } from '../loginServices';

const { SCOPE, KEY } = tenantCustomLinksSectionConfig;

export const useCustomLinks = () => {
  const stripes = useStripes();
  const [currentModule] = useCurrentModule();
  return stripes.customLinks.filter((i) => i.module === currentModule);
};

// read tenant's links from API, caching them permanently
export const useCustomLinksData = () => {
  const { getTenantPreference } = useTenantPreferences();

  const { isFetching, data, error } = useQuery(
    ['@stripes/core', SCOPE, KEY],
    () => getTenantPreference({ scope: SCOPE, key: KEY }).then(value => value?.data),
    { staleTime: Infinity },
  );

  return {
    data,
    error,
    isFetching,
  };
};

/**
 * Applications instantiate this component like
 *   <CustomLinksSection id="user-details" user={user} />
 * where user is an object in scope at runtime. `id` is the only requirement,
 * used along with the current namespace to retrieve links. Props are
 * interpolated into templates at runtime handlebars style; unmatched identifiers
 * are replaced with empty string.
 *
 * Links are stored in mod-settings at the tenant-level under a unique scope
 * and key. Probably, all tenant-level props should be aggregated under a
 * single key to avoid query proliferation.
 *
 * Buildtime configuration
 *   * package.json: add elements to the stripes.customMenus array shaped like
 *     { "id", "shape": [{ "path", "list", "prop" }] }
 *     id: unique identifier for this link within this application
 *     shape
 *       path: API path to retrive a single entry
 *       list: name of the list in the result set
 *       name given to this object at runtime
 *   * source: insert <CustomLinksSection id="..." {...} /> in an ActionMenu
 *   * settings: supply a route with a `component` function that returns
 *       () => <CustomLinksSettings />,
 *
 * Runtime configuration (supplied by tenants):
 *   text: text of the link
 *   link: href; links beginning / are treated as local
 *   show: whether to display a link (default: false)
 *
 * @param {*} props
 * @returns
 */
const CustomLinksSection = (props) => {
  const stripes = useStripes();
  const [namespace] = useNamespace();
  const { data, isFetching } = useCustomLinksData();

  if (isFetching) return null;

  // treat lodash templates like mustache templates
  const templateOptions = { interpolate: /{{([^{}]*)}}/g };

  const handlers = data?.filter(i => i.module === namespace && i.id === props.id && i.show === true);
  if (handlers?.length) {
    return handlers.map(handler => {
      let text = handler.text;
      try {
        text = template(handler.text, templateOptions)({ ...props, stripes });
      } catch (e) {
        console.error('custom link substitution failed in text!', e); // eslint-ignore-line no-console
      }

      let link = handler.link;
      try {
        link = template(handler.link, templateOptions)({ ...props, stripes });
      } catch (e) {
        console.error('custom link substitution failed in link!', e); // eslint-ignore-line no-console
      }

      text = text.replaceAll(/{{[^{}]*}}/g, '');
      link = link.replaceAll(/{{[^{}]*}}/g, '');

      return <Button
        allowAnchorClick
        buttonStyle="dropdownItem"
        href={handler.link.startsWith('/') ? undefined : link.replaceAll('"', "'")}
        key={link}
        to={handler.link.startsWith('/') ? link.replaceAll('"', "'") : undefined}
        >{text}</Button>;
    });
  }

  return null;
};

export default CustomLinksSection;

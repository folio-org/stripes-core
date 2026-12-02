import { useEffect, useState } from 'react';
import { template, templateSettings } from 'lodash';
import { useQuery } from 'react-query';

import { Button } from '@folio/stripes-components';

import { useStripes } from '../StripesContext';
import useNamespace from './Namespace/useNamespace';
import useCurrentModule from './ModuleHierarchy/useModuleHierarchy';
import { useTenantPreferences } from '../hooks';
import { tenantCustomMenuSectionConfig } from '../loginServices';

const { SCOPE, KEY } = tenantCustomMenuSectionConfig;

const menus = [
  { module: "@folio/users", id: "details" },
  { module: "@folio/users", id: "search" },
  { module: "@folio/inventory", id: "instance-details" },
  { module: "@folio/inventory", id: "search" },
];

export const useCustomMenus = () => {
  const [currentModule] = useCurrentModule();
  return menus.filter((i) => i.module === currentModule);
};

export const useCustomMenuData = () => {
  const { getTenantPreference } = useTenantPreferences();

  const { isFetching, data, error } = useQuery(
    ['@stripes/core', SCOPE, KEY],
    () => getTenantPreference({ scope: SCOPE, key: KEY }).then(value => value.data),
  );

  return {
    data,
    error,
    isFetching,
  };
};

const __data = [
  { module: '@folio/users', id: 'search', text: 'hola', link: 'https://duckduckgo.com/' },
  { module: '@folio/users', id: 'details', text: 'static link', link: 'https://duckduckgo.com/?q=whist&atb=v526-1&ia=web' },
  { module: '@folio/users', id: 'details', text: 'dynamic link', link: 'https://duckduckgo.com/?q={{user.barcode}}' },
  { module: '@folio/users', id: 'details', text: 'dynamic {{user.personal.firstName}} {{user.personal.lastName}}', link: 'https://duckduckgo.com/?q={{user.id}}' },

  //{ module: '@folio/inventory', id: 'search', text: 'static actions link', link: 'https://xkcd.com' },
  //{ module: '@folio/inventory', id: 'instance-details', text: 'dynamic {{instance.id}}', link: 'https://duckduckgo.com/?q={{instance.id}}' },
];


const CustomMenuSection = (props) => {
  const stripes = useStripes();
  const [namespace] = useNamespace();
  const { data, isFetching } = useCustomMenuData();

  // treat lodash templates like mustache templates
  templateSettings.interpolate = /{{([^{}]*)}}/g;

  if (isFetching) return null;

  const handlers = data.filter(i => i.module === namespace && i.id === props.id);
  if (handlers.length) {
    return handlers.map(handler => {
      const text = template(handler.text)({ ...props, stripes });
      const link = template(handler.link)({ ...props, stripes });

      return <Button
        buttonStyle="dropdownItem"
        href={handler.link.startsWith('/') ? undefined : link}
        key={link}
        to={handler.link.startsWith('/') ? link : undefined}
        >{text}</Button>;
    });
  }

  return null;
};

export default CustomMenuSection;

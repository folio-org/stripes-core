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

export const useCustomMenus = () => {
  const stripes = useStripes();
  const [currentModule] = useCurrentModule();
  return stripes.customLinks.filter((i) => i.module === currentModule);
};

export const useCustomMenuData = () => {
  const { getTenantPreference } = useTenantPreferences();

  const { isFetching, data, error } = useQuery(
    ['@stripes/core', SCOPE, KEY],
    () => getTenantPreference({ scope: SCOPE, key: KEY }).then(value => value?.data),
  );

  return {
    data,
    error,
    isFetching,
  };
};

const CustomMenuSection = (props) => {
  const stripes = useStripes();
  const [namespace] = useNamespace();
  const { data, isFetching } = useCustomMenuData();

  // treat lodash templates like mustache templates
  templateSettings.interpolate = /{{([^{}]*)}}/g;

  if (isFetching) return null;

  const handlers = data?.filter(i => i.module === namespace && i.id === props.id && i.show === true);
  if (handlers?.length) {
    return handlers.map(handler => {
      let text = handler.text;
      try {
        text = template(handler.text)({ ...props, stripes });
      } catch (e) {
        console.error('custom link substitution failed in text!', e); // eslint-ignore-line no-console
      }

      let link = handler.link;
      try {
        link = template(handler.link)({ ...props, stripes });
      } catch (e) {
        console.error('custom link substitution failed in link!', e); // eslint-ignore-line no-console
      }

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

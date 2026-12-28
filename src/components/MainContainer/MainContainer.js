import React, { useLayoutEffect } from 'react';
import PropTypes from 'prop-types';

import { Loading } from '@folio/stripes-components';

import { COLOR_SCHEME_KEY, settings } from '../../constants';
// import directly, not from '../../hooks': that index loads components, which would be a circular import
import useUserPreferences from '../../hooks/useUserPreferences';
import { withLastVisited } from '../LastVisited';

import css from './MainContainer.css';

const propTypes = {
  children: PropTypes.node.isRequired,
};

// default to light; a stored preference of dark or light wins, and 'os' defers to the OS-level setting
export const getColorScheme = (preferences = []) => {
  const userValue = preferences.find(p => p.key === COLOR_SCHEME_KEY)?.value;

  if (userValue === 'dark' || userValue === 'light') return userValue;

  if (userValue === 'os' && window.matchMedia?.('(prefers-color-scheme: dark)').matches) return 'dark';

  return 'light';
};

function MainContainer(props) {
  const { preferences, isLoading } = useUserPreferences({ scope: settings.SCOPE });

  useLayoutEffect(() => {
    if (!isLoading) {
      document.documentElement.setAttribute('data-color-scheme', getColorScheme(preferences));
    }
  }, [preferences, isLoading]);

  return (
    <div className={css.root}>
      {isLoading ? <Loading size="xlarge" /> : props.children}
    </div>
  );
}

MainContainer.propTypes = propTypes;

export default withLastVisited(MainContainer);

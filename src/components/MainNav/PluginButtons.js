import PropTypes from 'prop-types';

import NavDivider from './NavDivider';
import Pluggable from '../../Pluggable';
import { useModules } from '../../ModulesContext';
import css from './MainNav.css';

// render children followed by a divider, but only if there are children;
// otherwise render nothing, avoiding an orphaned divider.
const WithDivider = ({ children }) => (children ? (
  <>
    {children}
    <NavDivider md="hide" />
  </>
) : null);

WithDivider.propTypes = {
  children: PropTypes.node,
};

const PluginButtons = () => {
  const modules = useModules();

  const getNotifications = () => (
    modules.plugin?.some(p => p.pluginType === 'notifications') ? (
      <div className={css.mainNavButtons}>
        <Pluggable type="notifications" />
      </div>
    ) : null
  );

  return <WithDivider>{getNotifications()}</WithDivider>;
};

export default PluginButtons;

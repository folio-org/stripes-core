import NavDivider from './NavDivider';
import Pluggable from '../../Pluggable';
import { useModules } from '../../ModulesContext';
import css from './MainNav.css';

const PluginButtons = () => {
  const modules = useModules();

  if (modules.plugin?.some(p => p.pluginType === 'notifications')) {
    return (
      <>
        <div className={css.mainNavButtons}>
          <Pluggable type="notifications" />
        </div>
        <NavDivider md="hide" />
      </>
    );
  }
  return null;
}

export default PluginButtons;

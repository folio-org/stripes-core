import React, { useContext } from 'react';

export const modulesInitialState = {
  app: [],
  handler: [],
  myprofile: [],
  plugin: [],
  settings: [],
};

export const ModulesContext = React.createContext(modulesInitialState);
export default ModulesContext;
export const useModules = () => useContext(ModulesContext);

// true while modules that arrive asynchronously (e.g. from the entitlement
// registry) are still being loaded, i.e. while `ModulesContext` may be
// incomplete and a route that matches no module may not be a real 404.
export const ModulesLoadingContext = React.createContext(false);
export const useModulesLoading = () => useContext(ModulesLoadingContext);

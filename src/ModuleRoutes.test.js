import { MemoryRouter } from 'react-router-dom';

import { render, screen } from '@folio/jest-config-stripes/testing-library/react';

import ModuleRoutes from './ModuleRoutes';
import { ModulesContext, ModulesLoadingContext, modulesInitialState } from './ModulesContext';

jest.mock('@folio/stripes-components', () => ({
  LoadingView: () => <div>LoadingView</div>,
}));
jest.mock('./AppRoutes', () => () => <div>AppRoutes</div>);
jest.mock('./components', () => ({
  AuthenticatedError: () => <div>AuthenticatedError</div>,
  NoPermissionScreen: () => <div>NoPermissionScreen</div>,
  TitledRoute: ({ component }) => component,
}));

const stripes = {
  clone: jest.fn(),
  hasPerm: jest.fn(() => true),
  logger: {},
};

const modules = {
  ...modulesInitialState,
  app: [{ module: '@folio/inventory', route: '/inventory' }],
};

const renderRoutes = ({ isLoading = false, path = '/inventory', ctx = modules } = {}) => render(
  <MemoryRouter initialEntries={[path]}>
    <ModulesLoadingContext.Provider value={isLoading}>
      <ModulesContext.Provider value={ctx}>
        <ModuleRoutes stripes={stripes} />
      </ModulesContext.Provider>
    </ModulesLoadingContext.Provider>
  </MemoryRouter>
);

describe('ModuleRoutes', () => {
  it('shows a loading view, not a 404, while modules are loading', () => {
    renderRoutes({ isLoading: true, ctx: modulesInitialState });

    expect(screen.getByText('LoadingView')).toBeInTheDocument();
    expect(screen.queryByText('AuthenticatedError')).not.toBeInTheDocument();
    expect(screen.queryByText('AppRoutes')).not.toBeInTheDocument();
  });

  it('shows the error once loaded if no module matches the route', () => {
    renderRoutes({ path: '/nope' });

    expect(screen.getByText('AuthenticatedError')).toBeInTheDocument();
  });

  it('renders the module routes once loaded', () => {
    renderRoutes();

    expect(screen.getByText('AppRoutes')).toBeInTheDocument();
  });
});

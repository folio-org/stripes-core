import { MemoryRouter } from 'react-router-dom';

import {
  render,
  screen,
} from '@folio/jest-config-stripes/testing-library/react';

import * as handlerService from '../../handlerService';
import { ModulesContext } from '../../ModulesContext';
import { StripesContext } from '../../StripesContext';
import PluginButtons from './PluginButtons';

jest.mock('../../handlerService', () => ({
  ...jest.requireActual('../../handlerService'),
  handleEvent: jest.fn(),
}));

jest.unmock('@folio/stripes-components');

const NOTIFICATIONS_PLUGIN_MODULE = '@folio/ui-plugin';

const STRIPES = {
  config: {},
  connect: (f) => f,
  plugins: {
    notifications: NOTIFICATIONS_PLUGIN_MODULE,
  },
};

const NotificationPlugin = () => <>Trigger</>;

const buildPluginModule = (props) => ({
  pluginType: 'notifications',
  module: NOTIFICATIONS_PLUGIN_MODULE,
  getModule: () => NotificationPlugin,
  ...props,
});

const renderPluginButtons = (modules) => render(
  <PluginButtons />,
  {
    wrapper: ({ children }) => (
      <MemoryRouter>
        <StripesContext.Provider value={STRIPES}>
          <ModulesContext.Provider value={modules}>
            {children}
          </ModulesContext.Provider>
        </StripesContext.Provider>
      </MemoryRouter>
    ),
  },
);

describe('PluginButtons', () => {
  beforeEach(() => {
    handlerService.handleEvent.mockReturnValue(null);
  });

  afterEach(() => {
    handlerService.handleEvent.mockReset();
  });

  it('renders nothing when there are no plugins', () => {
    const { container } = renderPluginButtons({ plugin: [] });

    expect(container).toBeEmptyDOMElement();
  });

  it('renders nothing when plugin list is undefined', () => {
    const { container } = renderPluginButtons({});

    expect(container).toBeEmptyDOMElement();
  });

  it('renders nothing when only non-notifications plugins exist', () => {
    renderPluginButtons({ plugin: [buildPluginModule({ pluginType: 'find-user' })] });

    expect(screen.queryByText('Trigger')).not.toBeInTheDocument();
  });

  it('renders the notifications plugin when present', () => {
    renderPluginButtons({ plugin: [buildPluginModule()] });

    expect(screen.getByText('Trigger')).toBeInTheDocument();
  });
});

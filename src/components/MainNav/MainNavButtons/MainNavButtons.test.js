import { MemoryRouter } from 'react-router-dom';

import {
  render,
  screen,
} from '@folio/jest-config-stripes/testing-library/react';

import { ModulesContext } from '../../../ModulesContext';
import { StripesContext } from '../../../StripesContext';
import { MainNavButtons } from './MainNavButtons';

jest.unmock('@folio/stripes-components');

const STRIPES = {
  config: {},
  connect: (f) => f,
};

const defaultModules = {
  plugin: [],
};

const renderMainNavButtons = (modules = defaultModules, stripes = STRIPES) => render(
  <MainNavButtons />,
  {
    wrapper: ({ children }) => (
      <MemoryRouter>
        <StripesContext.Provider value={stripes}>
          <ModulesContext.Provider value={modules}>
            {children}
          </ModulesContext.Provider>
        </StripesContext.Provider>
      </MemoryRouter>
    ),
  },
);

describe('MainNavButtons', () => {
  describe('Help button', () => {
    it('renders the help button', () => {
      renderMainNavButtons();

      expect(screen.getByRole('link', { name: 'stripes-core.help' })).toBeInTheDocument();
    });

    it('uses config.helpUrl when provided', () => {
      renderMainNavButtons(
        defaultModules,
        {
          ...STRIPES,
          config: { helpUrl: 'https://custom-help.example.com' },
        }
      );

      expect(screen.getByRole('link', { name: 'stripes-core.help' })).toHaveAttribute('href', 'https://custom-help.example.com');
    });

    it('falls back to docs.folio.org when helpUrl is not configured', () => {
      renderMainNavButtons();

      expect(screen.getByRole('link', { name: 'stripes-core.help' })).toHaveAttribute('href', 'https://docs.folio.org');
    });
  });
});

import { render, screen } from '@folio/jest-config-stripes/testing-library/react';

import MainContainer, { getColorScheme } from './MainContainer';
import useUserPreferences from '../../hooks/useUserPreferences';

jest.mock('../LastVisited', () => ({
  withLastVisited: Component => Component,
}));

jest.mock('../../hooks/useUserPreferences', () => ({
  __esModule: true,
  default: jest.fn(),
}));

const mockMatchMedia = (prefersDark) => {
  window.matchMedia = jest.fn(query => ({
    matches: prefersDark && query === '(prefers-color-scheme: dark)',
  }));
};

const pref = value => [{ key: 'color-scheme', value }];

describe('getColorScheme', () => {
  const originalMatchMedia = window.matchMedia;

  afterEach(() => {
    window.matchMedia = originalMatchMedia;
  });

  it('defaults to light when there are no preferences', () => {
    mockMatchMedia(true);
    expect(getColorScheme()).toBe('light');
    expect(getColorScheme([])).toBe('light');
  });

  it('ignores preferences for other keys', () => {
    mockMatchMedia(true);
    expect(getColorScheme([{ key: 'other', value: 'dark' }])).toBe('light');
  });

  it('uses a stored "dark" regardless of the OS setting', () => {
    mockMatchMedia(false);
    expect(getColorScheme(pref('dark'))).toBe('dark');
  });

  it('uses a stored "light" regardless of the OS setting', () => {
    mockMatchMedia(true);
    expect(getColorScheme(pref('light'))).toBe('light');
  });

  it('uses dark for a stored "os" when the OS prefers dark', () => {
    mockMatchMedia(true);
    expect(getColorScheme(pref('os'))).toBe('dark');
  });

  it('uses light for a stored "os" when the OS does not prefer dark', () => {
    mockMatchMedia(false);
    expect(getColorScheme(pref('os'))).toBe('light');
  });

  it('uses light for a stored "os" when matchMedia is unavailable', () => {
    window.matchMedia = undefined;
    expect(getColorScheme(pref('os'))).toBe('light');
  });

  it('uses light for an unrecognized stored value', () => {
    mockMatchMedia(true);
    expect(getColorScheme(pref('purple'))).toBe('light');
  });
});

describe('MainContainer', () => {
  const originalMatchMedia = window.matchMedia;

  beforeEach(() => {
    mockMatchMedia(false);
    document.documentElement.removeAttribute('data-color-scheme');
  });

  afterEach(() => {
    window.matchMedia = originalMatchMedia;
  });

  it('requests preferences in the stripes-core scope', () => {
    useUserPreferences.mockReturnValue({ preferences: [], isLoading: false });
    render(<MainContainer><div>content</div></MainContainer>);

    expect(useUserPreferences).toHaveBeenCalledWith({ scope: 'stripes-core.prefs.manage' });
  });

  describe('while preferences are loading', () => {
    beforeEach(() => {
      useUserPreferences.mockReturnValue({ preferences: undefined, isLoading: true });
      render(<MainContainer><div>content</div></MainContainer>);
    });

    it('shows a spinner instead of the children', () => {
      expect(screen.getByText('Loading')).toBeInTheDocument();
      expect(screen.queryByText('content')).not.toBeInTheDocument();
    });

    it('does not set data-color-scheme', () => {
      expect(document.documentElement).not.toHaveAttribute('data-color-scheme');
    });
  });

  describe('once preferences are loaded', () => {
    it('shows the children', () => {
      useUserPreferences.mockReturnValue({ preferences: [], isLoading: false });
      render(<MainContainer><div>content</div></MainContainer>);

      expect(screen.getByText('content')).toBeInTheDocument();
      expect(screen.queryByText('Loading')).not.toBeInTheDocument();
    });

    it('sets data-color-scheme to light by default', () => {
      useUserPreferences.mockReturnValue({ preferences: [], isLoading: false });
      render(<MainContainer><div>content</div></MainContainer>);

      expect(document.documentElement).toHaveAttribute('data-color-scheme', 'light');
    });

    it('sets data-color-scheme to the stored preference', () => {
      useUserPreferences.mockReturnValue({ preferences: pref('dark'), isLoading: false });
      render(<MainContainer><div>content</div></MainContainer>);

      expect(document.documentElement).toHaveAttribute('data-color-scheme', 'dark');
    });

    it('sets data-color-scheme from the OS for a stored "os"', () => {
      mockMatchMedia(true);
      useUserPreferences.mockReturnValue({ preferences: pref('os'), isLoading: false });
      render(<MainContainer><div>content</div></MainContainer>);

      expect(document.documentElement).toHaveAttribute('data-color-scheme', 'dark');
    });
  });
});

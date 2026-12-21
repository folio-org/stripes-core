import { QueryClient, QueryClientProvider } from 'react-query';

import { render, renderHook, screen, waitFor } from '@folio/jest-config-stripes/testing-library/react';

import CustomLinksSection, { useCustomLinks, useCustomLinksData } from './CustomLinksSection';
import { useStripes } from '../StripesContext';
import useCurrentModule from './ModuleHierarchy/useModuleHierarchy';
import { useTenantPreferences } from '../hooks';

jest.mock('@folio/stripes-components', () => ({
  Button: ({ children, href, to }) => <a href={href} data-to={to}>{children}</a>,
}));
jest.mock('../StripesContext', () => ({ useStripes: jest.fn() }));
jest.mock('./Namespace/useNamespace', () => jest.fn(() => ['@folio/users']));
jest.mock('./ModuleHierarchy/useModuleHierarchy', () => jest.fn());
jest.mock('../hooks', () => ({ useTenantPreferences: jest.fn() }));

const getTenantPreference = jest.fn();

const wrapper = ({ children }) => (
  <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
    {children}
  </QueryClientProvider>
);

const link = (overrides = {}) => ({
  module: '@folio/users',
  id: 'details',
  show: true,
  text: 'Link',
  link: '/somewhere',
  ...overrides,
});

describe('CustomLinksSection', () => {
  beforeEach(() => {
    useStripes.mockReturnValue({ customLinks: [], okapi: { tenant: 'diku' } });
    useTenantPreferences.mockReturnValue({ getTenantPreference });
    getTenantPreference.mockReset();
  });

  describe('useCustomLinks', () => {
    it('returns only the links belonging to the current module', () => {
      const mine = { module: '@folio/users', id: 'a' };
      const other = { module: '@folio/inventory', id: 'b' };
      useStripes.mockReturnValue({ customLinks: [mine, other] });
      useCurrentModule.mockReturnValue(['@folio/users']);

      const { result } = renderHook(() => useCustomLinks());

      expect(result.current).toEqual([mine]);
    });
  });

  describe('useCustomLinksData', () => {
    it('returns the data of the tenant preference', async () => {
      const data = [link()];
      getTenantPreference.mockResolvedValue({ data });

      const { result } = renderHook(() => useCustomLinksData(), { wrapper });

      await waitFor(() => expect(result.current.isFetching).toBe(false));
      expect(result.current.data).toEqual(data);
      expect(getTenantPreference).toHaveBeenCalledWith({
        scope: 'stripes-core.prefs.manage',
        key: 'tenantCustomLinksSection',
      });
    });

    it('returns undefined data when there is no preference', async () => {
      getTenantPreference.mockResolvedValue(undefined);

      const { result } = renderHook(() => useCustomLinksData(), { wrapper });

      await waitFor(() => expect(result.current.isFetching).toBe(false));
      expect(result.current.data).toBeUndefined();
    });
  });

  describe('component', () => {
    const renderSection = (props = { id: 'details' }) => render(<CustomLinksSection {...props} />, { wrapper });

    it('renders nothing while fetching', () => {
      getTenantPreference.mockReturnValue(new Promise(() => {}));

      const { container } = renderSection();

      expect(container).toBeEmptyDOMElement();
    });

    it('renders nothing when there are no matching links', async () => {
      getTenantPreference.mockResolvedValue({ data: [link({ id: 'other' })] });

      const { container } = renderSection();

      await waitFor(() => expect(getTenantPreference).toHaveBeenCalled());
      expect(container).toBeEmptyDOMElement();
    });

    it('renders only links matching module and id with show === true', async () => {
      getTenantPreference.mockResolvedValue({
        data: [
          link({ text: 'shown' }),
          link({ text: 'hidden', show: false }),
          link({ text: 'wrong module', module: '@folio/inventory' }),
          link({ text: 'wrong id', id: 'search' }),
        ],
      });

      renderSection();

      expect(await screen.findByText('shown')).toBeInTheDocument();
      expect(screen.queryByText('hidden')).toBeNull();
      expect(screen.queryByText('wrong module')).toBeNull();
      expect(screen.queryByText('wrong id')).toBeNull();
    });

    it('treats links beginning with / as local (to) and others as external (href)', async () => {
      getTenantPreference.mockResolvedValue({
        data: [
          link({ text: 'local', link: '/users/view' }),
          link({ text: 'external', link: 'https://example.com' }),
        ],
      });

      renderSection();

      const local = await screen.findByText('local');
      expect(local).toHaveAttribute('data-to', '/users/view');
      expect(local).not.toHaveAttribute('href');

      const external = screen.getByText('external');
      expect(external).toHaveAttribute('href', 'https://example.com');
      expect(external).not.toHaveAttribute('data-to');
    });

    it('interpolates props into text and link', async () => {
      getTenantPreference.mockResolvedValue({
        data: [link({ text: 'Hello {{user.name}}', link: '/users/{{user.id}}' })],
      });

      renderSection({ id: 'details', user: { id: 'u1', name: 'Ada' } });

      const a = await screen.findByText('Hello Ada');
      expect(a).toHaveAttribute('data-to', '/users/u1');
    });

    it('replaces unmatched identifiers with the empty string', async () => {
      getTenantPreference.mockResolvedValue({
        data: [link({ text: 'x{{nope}}y', link: '/a{{nope}}b' })],
      });

      jest.spyOn(console, 'error').mockImplementation(() => {});
      renderSection();

      const a = await screen.findByText('xy');
      expect(a).toHaveAttribute('data-to', '/ab');
      console.error.mockRestore();
    });

    it('replaces double quotes in links with single quotes', async () => {
      getTenantPreference.mockResolvedValue({
        data: [link({ text: 'quoted', link: 'https://example.com/?q="a"' })],
      });

      renderSection();

      expect(await screen.findByText('quoted')).toHaveAttribute('href', "https://example.com/?q='a'");
    });
  });
});

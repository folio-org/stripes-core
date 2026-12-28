import { renderHook, waitFor } from '@folio/jest-config-stripes/testing-library/react';
import {
  QueryClient,
  QueryClientProvider,
} from 'react-query';

import useUserPreferences, { USER_PREFERENCES_QUERY_KEY } from './useUserPreferences';

const items = [
  { id: '1', scope: 'test.manage', key: 'a', value: 'x', userId: 'test-user' },
  { id: '2', scope: 'test.manage', key: 'b', value: 'y', userId: 'test-user' },
];

const mockGet = jest.fn(() => ({ json: () => Promise.resolve({ items }) }));

jest.mock('../useOkapiKy', () => ({
  __esModule: true,
  default: jest.fn(() => ({ get: mockGet })),
}));

let mockUser = { user: { id: 'test-user' } };

jest.mock('../StripesContext', () => ({
  useStripes: () => ({ user: mockUser }),
}));

// eslint-disable-next-line react/prop-types
const wrapper = ({ children }) => (
  <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
    {children}
  </QueryClientProvider>
);

describe('useUserPreferences', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockUser = { user: { id: 'test-user' } };
  });

  it('exports a query key', () => {
    expect(USER_PREFERENCES_QUERY_KEY).toEqual(['stripes-core', 'userPreferences']);
  });

  it('retrieves every preference for the user and scope', async () => {
    const { result } = renderHook(() => useUserPreferences({ scope: 'test.manage' }), { wrapper });

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(result.current.preferences).toEqual(items);
    expect(mockGet).toHaveBeenCalledTimes(1);

    const url = mockGet.mock.calls[0][0];
    expect(url).toContain('userId=="test-user"');
    expect(url).toContain('scope=="test.manage"');
    expect(url).not.toContain('key==');
  });

  it('uses a provided userId in preference to the current user', async () => {
    const { result } = renderHook(() => useUserPreferences({ scope: 'test.manage', userId: 'other-user' }), { wrapper });

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(mockGet.mock.calls[0][0]).toContain('userId=="other-user"');
  });

  it('does not query when there is no user id', () => {
    mockUser = undefined;

    const { result } = renderHook(() => useUserPreferences({ scope: 'test.manage' }), { wrapper });

    expect(mockGet).not.toHaveBeenCalled();
    expect(result.current.preferences).toBeUndefined();
  });
});

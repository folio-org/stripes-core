import { useQuery } from 'react-query';

import useOkapiKy from '../useOkapiKy';
import { useStripes } from '../StripesContext';

export const USER_PREFERENCES_QUERY_KEY = ['stripes-core', 'userPreferences'];

// fetch all of a user's preferences in a given scope
const useUserPreferences = ({ scope, userId: providedUserId }) => {
  const { user } = useStripes();
  const ky = useOkapiKy();

  const userId = providedUserId || user?.user?.id;

  const { data, isLoading } = useQuery(
    [...USER_PREFERENCES_QUERY_KEY, userId, scope],
    async () => {
      const resp = await ky.get(`settings/entries?query=userId=="${userId}" and scope=="${scope}"&limit=1000`).json();
      return resp.items;
    },
    { enabled: !!userId },
  );

  return { preferences: data, isLoading };
};

export default useUserPreferences;

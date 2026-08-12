import { useState, useCallback } from 'react';

export function useRefresh(fetchFunction) {
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await fetchFunction();
    } finally {
      setRefreshing(false);
    }
  }, [fetchFunction]);

  return { refreshing, onRefresh };
}
import { useEffect, useState, useSyncExternalStore } from 'react';

import { getDataVersion, subscribeDataChanged } from '@/db/events';

export interface QueryResult<T> {
  data: T | undefined;
  error: Error | null;
  loading: boolean;
}

/**
 * Runs an async query and re-runs it whenever `key` changes or any repository
 * write happens. `key` must uniquely describe the query's inputs.
 */
export function useQuery<T>(key: string, fetcher: () => Promise<T>): QueryResult<T> {
  const version = useSyncExternalStore(subscribeDataChanged, getDataVersion, getDataVersion);
  const [state, setState] = useState<{ key: string; data: T | undefined; error: Error | null; settledFor: string | null }>({
    key,
    data: undefined,
    error: null,
    settledFor: null,
  });
  const requestId = `${key}#${version}`;

  useEffect(() => {
    let cancelled = false;
    fetcher().then(
      (data) => {
        if (!cancelled) setState({ key, data, error: null, settledFor: requestId });
      },
      (error: unknown) => {
        if (!cancelled) {
          setState((s) => ({ ...s, key, error: error instanceof Error ? error : new Error(String(error)), settledFor: requestId }));
        }
      },
    );
    return () => {
      cancelled = true;
    };
    // `fetcher` is intentionally excluded: `key` describes its inputs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [requestId]);

  // Keep showing previous data for the same key while refetching (no flicker).
  const data = state.key === key ? state.data : undefined;
  return { data, error: state.error, loading: state.settledFor !== requestId && data === undefined };
}

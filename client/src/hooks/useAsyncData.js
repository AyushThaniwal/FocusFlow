import { useCallback, useEffect, useState } from 'react';
import { errorMessage } from '../utils/format';

export function useAsyncData(loader, deps) {
  const [state, setState] = useState({ loading: true, error: '', data: null });

  const reload = useCallback(async () => {
    setState((current) => ({ ...current, loading: true, error: '' }));
    try {
      const data = await loader();
      setState({ loading: false, error: '', data });
    } catch (error) {
      setState((current) => ({
        loading: false,
        error: errorMessage(error),
        data: current.data,
      }));
    }
  }, deps);

  useEffect(() => {
    reload();
  }, [reload]);

  return { ...state, reload };
}

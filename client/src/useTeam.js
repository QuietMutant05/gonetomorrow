import { useCallback, useEffect, useState } from 'react';
import { api } from './api.js';

// Loads the team when a page opens. `change` does one change and then loads it again,
// so the screen always matches the database.
export function useTeam() {
  const [team, setTeam] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    // If the user leaves the page before the answer arrives, the answer is ignored.
    let ignore = false;
    api
      .getTeam()
      .then((data) => !ignore && setTeam(data))
      .catch((err) => !ignore && setError(err.message));
    return () => {
      ignore = true;
    };
  }, []);

  const change = useCallback(async (action) => {
    try {
      await action();
      setTeam(await api.getTeam());
      setError('');
      return true;
    } catch (err) {
      setError(err.message);
      return false;
    }
  }, []);

  return { team, error, change };
}

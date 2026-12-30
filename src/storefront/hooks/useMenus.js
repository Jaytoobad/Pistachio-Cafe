import { useState, useEffect, useCallback } from 'react';
import { isSupabaseConfigured } from '../../lib/supabase';
import { MOCK_MENUS } from '../data/mockData';
import { fetchMenu } from '../services/dishes.index';

// When Supabase is configured the menu comes from Supabase only; a failed
// request sets `error` so the page can show "We couldn't load the menu"
// with a "Try again" button. Mock data is used only when Supabase isn't
// configured.
export function useMenus() {
  const [menus, setMenus] = useState(() => (isSupabaseConfigured ? [] : MOCK_MENUS));
  const [loading, setLoading] = useState(!isSupabaseConfigured);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchMenu();
      if (Array.isArray(data) && data.length > 0) setMenus(data);
      else setMenus([]);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  return { menus, loading, error, retry: load };
}

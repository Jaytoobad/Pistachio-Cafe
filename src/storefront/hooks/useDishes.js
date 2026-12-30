import { useState, useEffect, useCallback } from 'react';
import { isSupabaseConfigured } from '../../lib/supabase';
import { MOCK_DISHES, MOCK_MENUS } from '../data/mockData';
import { fetchAvailableDishes, fetchAvailableDishesBySlug } from '../services/dishes.index';

// When Supabase is configured the dishes come from Supabase only; a failed
// request sets `error` so the page can show "We couldn't load the menu"
// with a "Try again" button. Mock data is used only when Supabase isn't
// configured.
export function useDishes(menuSlug = null) {
  const [dishes, setDishes] = useState(() => (isSupabaseConfigured ? [] : filterBySlug(MOCK_DISHES, menuSlug)));
  const [loading, setLoading] = useState(!isSupabaseConfigured);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = menuSlug
        ? await fetchAvailableDishesBySlug(menuSlug)
        : await fetchAvailableDishes();
      if (Array.isArray(data)) setDishes(data);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, [menuSlug]);

  useEffect(() => { load(); }, [load]);

  return { dishes, loading, error, retry: load };
}

function menuIdForSlug(slug) {
  const m = MOCK_MENUS.find((x) => x.slug === slug);
  return m ? m.id : null;
}

function filterBySlug(list, slug) {
  if (!slug) return list;
  const id = menuIdForSlug(slug);
  if (!id) return list;
  return list.filter((d) => d.menu_id === id);
}

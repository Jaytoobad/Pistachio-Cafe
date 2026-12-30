import { useEffect, useSyncExternalStore } from 'react';
import { supabase, isSupabaseConfigured } from '../../lib/supabase';
import { applyHours, subscribeHours, getHoursVersion } from '../config';

let requested = false;

// Loads the admin's opening hours once and re-renders when they arrive.
// If the request fails, the default hours stay in place.
export function useHours() {
  useEffect(() => {
    if (requested || !isSupabaseConfigured || !supabase) return;
    requested = true;
    supabase.from('site_settings').select('value').eq('key', 'hours').maybeSingle()
      .then(({ data, error }) => {
        if (error) { requested = false; return; }
        let value = data?.value;
        if (typeof value === 'string') { try { value = JSON.parse(value); } catch { return; } }
        applyHours(value);
      })
      .catch(() => { requested = false; });
  }, []);
  return useSyncExternalStore(subscribeHours, getHoursVersion);
}

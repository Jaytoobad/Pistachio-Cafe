import { supabase, isSupabaseConfigured } from '../../lib/supabase';

// Published events from the live database. Drafts are never returned (the
// database policy hides them too). If the events table has not been created
// yet, or Supabase is not configured, the page simply shows its empty state.
export async function fetchPublicEvents() {
  if (!isSupabaseConfigured || !supabase) return [];
  const { data, error } = await supabase
    .from('events')
    .select('id, title, description, starts_at, ends_at, venue, cover_url, registration_url, status, is_featured')
    .in('status', ['published', 'completed', 'cancelled'])
    .order('starts_at', { ascending: true });
  if (error) return [];
  return data || [];
}

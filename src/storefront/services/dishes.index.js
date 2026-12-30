import { isSupabaseConfigured, supabase, withReadTimeout } from '../../lib/supabase';
import { MOCK_MENUS, MOCK_DISHES } from '../data/mockData';

// Menu data comes from Supabase when it is configured. When it isn't
// configured (no env vars yet), the site renders mock data so the owner can
// preview the layout. A configured Supabase that fails never silently falls
// back to mock data - the error propagates so the page can show its error
// state with a "Try again" button.

export async function fetchMenu() {
  if (!isSupabaseConfigured || !supabase) return MOCK_MENUS;
  const { data, error } = await withReadTimeout(supabase.from('menus').select('*').order('sort_order'));
  if (error) throw error;
  return data || [];
}

export async function fetchDishes() {
  if (!isSupabaseConfigured || !supabase) return MOCK_DISHES;
  const { data, error } = await withReadTimeout(supabase.from('dishes').select('*, menus(name)').order('sort_order'));
  if (error) throw error;
  return data || [];
}

export async function fetchAvailableDishes(menuId = null) {
  if (!isSupabaseConfigured || !supabase) {
    let items = MOCK_DISHES.filter((d) => d.is_available !== false);
    if (menuId) items = items.filter((d) => d.menu_id === menuId);
    return items;
  }
  let q = supabase
    .from('dishes')
    .select('*, menus(name)')
    .eq('is_available', true)
    .order('sort_order');
  if (menuId) q = q.eq('menu_id', menuId);
  const { data, error } = await withReadTimeout(q);
  if (error) throw error;
  return data || [];
}

export async function fetchAvailableDishesBySlug(slug) {
  const mockItems = () => {
    const menu = MOCK_MENUS.find((m) => m.slug === slug);
    if (!menu) return [];
    return MOCK_DISHES.filter((d) => d.is_available !== false && d.menu_id === menu.id);
  };

  if (!isSupabaseConfigured || !supabase) return mockItems();

  const menus = await fetchMenu();
  const menu = menus.find((m) => m.slug === slug);
  if (!menu) return mockItems();
  const { data, error } = await withReadTimeout(supabase
    .from('dishes')
    .select('*, menus(name)')
    .eq('is_available', true)
    .eq('menu_id', menu.id)
    .order('sort_order'));
  if (error) throw error;
  return data || [];
}

export async function fetchFeaturedDishes() {
  if (!isSupabaseConfigured || !supabase) {
    const byCat = {};
    MOCK_DISHES.filter((d) => d.is_available !== false).forEach((p) => {
      const key = p.menu_id;
      if (!byCat[key]) byCat[key] = [];
      byCat[key].push(p);
    });
    return MOCK_MENUS
      .map((c) => {
        const list = byCat[c.id] || [];
        const featured = list.find((p) => p.is_featured) || list[0];
        if (!featured) return null;
        return { ...featured, menu_name: c.name };
      })
      .filter(Boolean);
  }
  try {
    const [cats, dishes] = await Promise.all([fetchMenu(), fetchAvailableDishes()]);
    const byCat = {};
    (dishes || []).forEach((p) => {
      const key = p.menu_id;
      if (!byCat[key]) byCat[key] = [];
      byCat[key].push(p);
    });
    return (cats || [])
      .map((c) => {
        const list = byCat[c.id] || [];
        const featured = list.find((p) => p.is_featured) || list[0];
        if (!featured) return null;
        return { ...featured, menu_name: c.name };
      })
      .filter(Boolean);
  } catch (err) {
    if (import.meta.env.DEV) console.warn('fetchFeaturedDishes failed:', err);
    return [];
  }
}
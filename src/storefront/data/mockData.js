import { PISTACHIO_MENUS, PISTACHIO_DISHES } from './pistachioMenu';

// Demo menu: the real Pistachio Ghana menu, copied from the supplied PDF.
// It is only shown when Supabase is not configured. Live data always wins.
export const MOCK_MENUS = PISTACHIO_MENUS;
export const MOCK_DISHES = PISTACHIO_DISHES;

export const MOCK_SETTINGS = {
  cafe_name: 'Pistachio Cafe',
  tagline: 'Elegance you can taste',
  address: 'Spintex, Accra, Ghana',
  instagram: '@pistachio.ghana',
  phone: '',
  whatsapp: '',
  email: 'hello@pistachio.cafe',
  is_open: true,
  accepting_order: true,
};
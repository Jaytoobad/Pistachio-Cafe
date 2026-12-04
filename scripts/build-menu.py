import json, re, os, shutil, unicodedata, warnings
warnings.filterwarnings('ignore')
ROOT = '/home/claude/Pistachio-Cafe'
items = json.load(open('menu_raw.json'))

CATEGORY_ORDER = ['Starters', 'Sandwiches', 'Manakeesh', 'Wraps', 'Bakery & Pastries', 'Kids Meal', 'Kernels', 'Assorted Chocolates',
                  'Pizzas', 'Salads', 'Espresso Coffee And More', 'Ice Drinks', 'Frappe', 'Smoothies', 'Fresh Juices', 'Milkshakes',
                  'Beverages', 'Hookah', 'Crepes, Pancakes And Icecream', 'Mojito', 'Healthy Picks']
# Photos that clearly belong to a different product are withheld rather than shown on the wrong dish.
WITHHOLD = {
 ('Espresso Coffee And More', 'Latte'): 'Photo shows an iced coffee glass, shared with Spanish Latte',
 ('Espresso Coffee And More', 'Spanish Latte'): 'Photo shows an iced coffee glass, shared with Latte',
 ('Espresso Coffee And More', 'Flavored Latte'): 'Photo shows an iced latte, shared with three iced drinks',
 ('Espresso Coffee And More', 'White Mocha'): 'Same hot flat-lay photo is used on six different drinks',
 ('Espresso Coffee And More', 'Hot Chocolate'): 'Same hot flat-lay photo is used on six different drinks',
 ('Ice Drinks', 'Iced White Mocha'): 'Hot-drink photo used for an iced drink',
 ('Ice Drinks', 'Iced Caramel Macchiato'): 'Hot-drink photo used for an iced drink',
 ('Frappe', 'Caramel Frappe'): 'Hot-drink photo used for a frappe',
 ('Milkshakes', 'Strawberry Matcha Cream'): 'Photo shows a plain strawberry shake, shared with Strawberry Cream',
}
def slugify(t):
    t = unicodedata.normalize('NFKD', t).encode('ascii', 'ignore').decode()
    t = t.replace('&', ' and ').replace('+', ' plus ')
    return re.sub(r'[^a-z0-9]+', '-', t.lower()).strip('-')

def clean_desc(it):
    d = it['description'].replace('\U0001F336\ufe0f', '').replace('\U0001F336', '').strip()
    return re.sub(r'\s+', ' ', d)

for it in items:
    it['spicy'] = bool(it.get('emoji')) or '\U0001F336' in it['source_name']
    it['description'] = clean_desc(it)
    it['name'] = it['name'].replace('\U0001F336\ufe0f', '').replace('\U0001F336', '').strip()

# duplicate display names across categories get a category suffix on the slug only
count = {}
for it in items: count[it['name']] = count.get(it['name'], 0) + 1

menus = []
for i, c in enumerate(CATEGORY_ORDER):
    menus.append(dict(slug=slugify(c), name=c, sort_order=i))
menu_slug = {m['name']: m['slug'] for m in menus}

# one dish row per priced option, so the server prices every order by dish id
dishes, seen_slug = [], set()
photo_owner = {}       # xref -> slug of the first dish that shows it
order_in_cat = {}
review_withheld, review_shared = [], []
xref_users = {}
for it in items:
    if it['image_xref']: xref_users.setdefault(it['image_xref'], []).append(it['name'])

for it in items:
    if not it['prices']: continue
    sizes = it['prices']
    for p in sizes:
        label = p['label']; note = p['note']
        suffix = ''
        if label: suffix = f' ({label})'
        elif note: suffix = ' (mini, per pc)'
        name = it['name'] + suffix
        base = slugify(it['name']) + (('-' + slugify(it['category'])) if count[it['name']] > 1 else '')
        slug = base + (('-' + slugify(label)) if label else '')
        while slug in seen_slug: slug += '-2'
        seen_slug.add(slug)
        withheld = (it['category'], it['name']) in WITHHOLD
        photo = None
        if it['image_xref'] and not withheld:
            owner = photo_owner.setdefault(it['image_xref'], slugify(it['name']) + (('-' + slugify(it['category'])) if count[it['name']] > 1 else ''))
            photo = owner
        k = menu_slug[it['category']]
        order_in_cat[k] = order_in_cat.get(k, 0) + 1
        tags = []
        if it['popular']: tags.append('popular')
        if it['when_available']: tags.append('when-available')
        if it['spicy']: tags.append('spicy')
        dishes.append(dict(menu=k, slug=slug, name=name, description=it['description'], price=p['amount'], photo=photo,
                           tags=tags, is_featured=bool(it['popular']), sort_order=order_in_cat[k], source_page=it['page'],
                           source_name=it['source_name']))
for it in items:
    if (it['category'], it['name']) in WITHHOLD: review_withheld.append((it['category'], it['name'], WITHHOLD[(it['category'], it['name'])]))

# in-store items (no price in the source): shown on the menu page, never orderable
instore = []
for it in items:
    if not it['prices']:
        owner = slugify(it['name'])
        photo_owner.setdefault(it['image_xref'], owner)
        instore.append(dict(menu=menu_slug[it['category']], name=it['name'], note=it['price_note'], photo=photo_owner[it['image_xref']] if it['image_xref'] else None, category=it['category']))

# copy the photos under meaningful names
dest = os.path.join(ROOT, 'public/images/menu'); shutil.rmtree(dest, ignore_errors=True); os.makedirs(dest)
for xref, slug in photo_owner.items():
    for w in (480, 960):
        shutil.copy(f'img/{xref}-{w}.webp', os.path.join(dest, f'{slug}-{w}.webp'))
print('photos copied:', len(photo_owner))

for d in dishes:
    d['image_url'] = f"/images/menu/{d['photo']}-960.webp" if d['photo'] else None

os.makedirs(f'{ROOT}/docs/menu-import', exist_ok=True); os.makedirs(f'{ROOT}/supabase/menu-import', exist_ok=True); os.makedirs(f'{ROOT}/scripts', exist_ok=True)
json.dump(dict(source='Pistachio_Ghana.pdf (print of the Pistachio Ghana menu site, 16 pages)', currency_note='Prices are printed as GHS in the source and shown as GH\u20b5 on the site.',
               categories=menus, items=items), open(f'{ROOT}/docs/menu-import/menu-source.json', 'w'), indent=1, ensure_ascii=False)

# ---- JS module (ASCII only; the project's build rejects non-ASCII source) ----
js_menus = [dict(id='m-' + m['slug'], slug=m['slug'], name=m['name'], sort_order=m['sort_order'], is_visible=True) for m in menus]
js_dishes = [dict(id='d-' + d['slug'], slug=d['slug'], menu_id='m-' + d['menu'], name=d['name'], description=d['description'], price=d['price'],
                  image_url=d['image_url'], is_available=True, is_featured=d['is_featured'], is_hidden=False, tags=d['tags'], sort_order=d['sort_order']) for d in dishes]
js_instore = [dict(menu_id='m-' + x['menu'], name=x['name'], note=x['note'], image_url=(f"/images/menu/{x['photo']}-960.webp" if x['photo'] else None)) for x in instore]
with open(f'{ROOT}/src/storefront/data/pistachioMenu.js', 'w') as f:
    f.write('// Generated from the Pistachio Ghana menu PDF by scripts/build-menu.py. Do not edit by hand.\n')
    f.write('// Names, descriptions and prices are copied exactly as printed (including source spellings).\n')
    f.write('// Used as the demo menu when Supabase is not configured. Live data always wins.\n')
    f.write('export const PISTACHIO_MENUS = ' + json.dumps(js_menus, indent=1) + ';\n\n')
    f.write('export const PISTACHIO_DISHES = ' + json.dumps(js_dishes, indent=1) + ';\n\n')
    f.write('// Counter items that have no printed price. Shown on the menu, not orderable online.\n')
    f.write('export const PISTACHIO_IN_STORE = ' + json.dumps(js_instore, indent=1) + ';\n')

# ---- SQL import (opt-in, never touches existing rows) ----
def q(s): return "'" + s.replace("'", "''") + "'"
with open(f'{ROOT}/supabase/menu-import/pistachio-menu-import.sql', 'w') as f:
    f.write('-- Pistachio Cafe: import the menu from the Pistachio Ghana PDF.\n-- NOT run automatically. Review docs/menu-import/REVIEW.md first, then run in the Supabase SQL editor.\n')
    f.write('-- Safe by design: only INSERTS, and skips any menu or dish that already exists (matched by name).\n-- Existing menus, dishes, prices and orders are never changed or deleted.\n')
    f.write('-- Photos referenced here are in public/images/menu and are deployed with the site.\n\nbegin;\n\n')
    f.write('insert into public.menus (name, slug, sort_order, is_visible)\nselect v.name, v.slug, v.sort_order, true\nfrom (values\n')
    f.write(',\n'.join(f"  ({q(m['name'])}, {q(m['slug'])}, {m['sort_order']})" for m in menus))
    f.write('\n) as v(name, slug, sort_order)\nwhere not exists (select 1 from public.menus m where lower(m.name) = lower(v.name) or m.slug = v.slug);\n\n')
    f.write('insert into public.dishes (menu_id, name, slug, description, price, image_url, is_available, is_featured, is_hidden, tags, sort_order)\n')
    f.write('select m.id, v.name, v.slug, v.description, v.price, v.image_url, true, v.is_featured, false, v.tags, v.sort_order\nfrom (values\n')
    rows = []
    for d in dishes:
        tg = "ARRAY[" + ','.join(q(t) for t in d['tags']) + "]::text[]" if d['tags'] else "ARRAY[]::text[]"
        img = q(d['image_url']) if d['image_url'] else 'NULL::text'
        rows.append(f"  ({q(menu_slug_name)}, " if False else f"  ({q(next(m['name'] for m in menus if m['slug']==d['menu']))}, {q(d['name'])}, {q(d['slug'])}, {q(d['description'])}, {d['price']:.2f}, {img}, {'true' if d['is_featured'] else 'false'}, {tg}, {d['sort_order']})")
    f.write(',\n'.join(rows))
    f.write('\n) as v(menu_name, name, slug, description, price, image_url, is_featured, tags, sort_order)\njoin public.menus m on lower(m.name) = lower(v.menu_name)\n')
    f.write('where not exists (select 1 from public.dishes d where d.menu_id = m.id and lower(d.name) = lower(v.name));\n\ncommit;\n')

print(len(dishes), 'dish rows,', len(menus), 'menus,', len(instore), 'in-store items')
json.dump(dict(withheld=review_withheld, shared={str(k): v for k, v in xref_users.items() if len(v) > 1}), open('review_data.json', 'w'), indent=1)

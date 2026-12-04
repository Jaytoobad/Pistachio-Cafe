import pymupdf, json, re, warnings
warnings.filterwarnings('ignore')
doc = pymupdf.open('/mnt/user-data/uploads/Pistachio_Ghana.pdf')

CAT_X, ITEM_X = 140, 150
items, flags = [], []
category = None

def spans_of(page):
    out = []
    for b in page.get_text('dict')['blocks']:
        if b['type'] != 0: continue
        for l in b['lines']:
            for s in l['spans']:
                t = s['text'].replace('\u00a0', ' ').strip()
                if t and 20 < s['bbox'][1] < 760:
                    out.append(dict(x=s['bbox'][0], y0=s['bbox'][1], y1=s['bbox'][3], size=round(s['size'], 1), color=s['color'], font=s['font'], text=t))
    return sorted(out, key=lambda s: (round(s['y0']), s['x']))

def images_of(page):
    res = []
    for img in page.get_images(full=True):
        xref, w, h = img[0], img[2], img[3]
        if w < 150 or h < 150: continue
        for r in page.get_image_rects(xref):
            if r.width >= 40 and r.height >= 40 and r.x0 < 140:
                res.append(dict(xref=xref, w=w, h=h, cy=(r.y0 + r.y1) / 2, y0=r.y0, y1=r.y1))
    return res

for pno, page in enumerate(doc, 1):
    spans = spans_of(page)
    imgs = images_of(page)
    cur = None
    def flush():
        global cur
        if cur: items.append(cur); cur = None
    for s in spans:
        if s['size'] == 12.0 and s['x'] < CAT_X and s['color'] == 0x262626:
            flush(); category = s['text']; continue
        if s['size'] == 9.0 and s['color'] == 0x171717 and s['x'] >= ITEM_X and s['x'] < 160 and not (cur and abs(s['y0'] - cur['_ny']) < 3):
            flush()
            cur = dict(category=category, name=s['text'], description='', prices=[], popular=False, page=pno, _ny=s['y0'], _y0=s['y0'], _y1=s['y1'], _raw=[])
            continue
        if cur is None: continue
        cur['_y1'] = max(cur['_y1'], s['y1'])
        cur['_raw'].append(s)
        # inline tag next to the name ("Popular")
        if abs(s['y0'] - cur['_ny']) < 4 and s['x'] > 160:
            if s['text'].lower() == 'popular': cur['popular'] = True
            else: cur['name'] += ' ' + s['text']
            continue
    flush()
    # attach images by vertical position within this page
    page_items = [i for i in items if i['page'] == pno]
    for it in page_items:
        mid = (it['_y0'] + it['_y1']) / 2
        best = None
        for im in imgs:
            d = abs(im['cy'] - (it['_y0'] + 12))
            if d < 40 and (best is None or d < best[0]): best = (d, im)
        it['image_xref'] = best[1]['xref'] if best else None
        it['image_size'] = [best[1]['w'], best[1]['h']] if best else None

# interpret the raw spans of each item into description, prices
PRICE_ANY = re.compile(r'GHS')
SIZED = re.compile(r'(M|L|S|XL|1/2 kg|1 kg|\d+ ?kg)\s*:?\s*GHS\s*([0-9]+(?:\.[0-9]+)?)')
SINGLE = re.compile(r'GHS\s*([0-9]+(?:\.[0-9]+)?)\s*(\(.*\))?')
for it in items:
    raw = it.pop('_raw'); it.pop('_ny'); it.pop('_y0'); it.pop('_y1')
    desc_parts, prices, price_note = [], [], None
    lines, anchor = {}, None
    for s in sorted(raw, key=lambda s: s['y0']):
        if anchor is None or s['y0'] - anchor > 3.5: anchor = s['y0']
        lines.setdefault(anchor, []).append(s)
    for y in sorted(lines):
        row = sorted(lines[y], key=lambda s: s['x'])
        if any(s['text'].lower() == 'popular' for s in row): it['popular'] = True
        row = [s for s in row if s['text'].lower() != 'popular']
        if not row: continue
        emoji = [s['text'] for s in row if 'Emoji' in s['font']]
        if emoji:
            it['emoji'] = ''.join(emoji); row = [s for s in row if 'Emoji' not in s['font']]
            if not row: continue
        text = ' '.join(s['text'] for s in row)
        green = any(s['color'] == 0x9fbe7e for s in row)
        if PRICE_ANY.search(text):
            sized = SIZED.findall(text)
            if sized:
                for label, amt in sized:
                    prices.append(dict(label=label, amount=float(amt), note=None))
            else:
                m = SINGLE.search(text)
                prices.append(dict(label=None, amount=float(m.group(1)), note=(m.group(2) or None)))
        elif green:
            price_note = text            # e.g. "Visit our store to customize your own order"
        else:
            desc_parts.append(text)
    it['description'] = ' '.join(desc_parts).strip()
    it['prices'] = prices
    it['price_note'] = price_note
    nm = it['name']
    it['source_name'] = nm + ((' ' + it['emoji']) if it.get('emoji') else '')
    it['when_available'] = bool(re.search(r'\(When Available\)', nm, re.I))
    it['name'] = re.sub(r'\s*\(When Available\)', '', nm, flags=re.I).strip()

json.dump(items, open('menu_raw.json', 'w'), indent=1, ensure_ascii=False)
print(len(items), 'items;', len({i['image_xref'] for i in items if i['image_xref']}), 'unique images;', sum(1 for i in items if not i['image_xref']), 'without image')
from collections import Counter
print(Counter(i['category'] for i in items))

"""Extract the original menu photos embedded in the Pistachio Ghana PDF and
write web-ready WebP files. Run from the project root:
    python3 scripts/extract-menu-images.py <menu.pdf> <menu.json> <out-dir>
Originals are read straight from the PDF stream, so nothing is re-drawn."""
import sys, json, os, warnings
warnings.filterwarnings('ignore')
import pymupdf
from PIL import Image

pdf, menu_json, out = sys.argv[1:4]
os.makedirs(out, exist_ok=True)
doc = pymupdf.open(pdf)
items = json.load(open(menu_json))
SIZES = (480, 960)

def to_rgb(xref):
    pix = pymupdf.Pixmap(doc, xref)
    smask = doc.xref_get_key(xref, 'SMask')
    if pix.n - pix.alpha > 3: pix = pymupdf.Pixmap(pymupdf.csRGB, pix)
    img = Image.frombytes('RGBA' if pix.alpha else 'RGB', (pix.width, pix.height), pix.samples)
    if smask[0] == 'xref':                       # flatten a separate transparency mask on white
        mx = int(smask[1].split()[0])
        m = pymupdf.Pixmap(doc, mx)
        mask = Image.frombytes('L', (m.width, m.height), m.samples).resize(img.size)
        base = Image.new('RGB', img.size, (255, 255, 255)); base.paste(img.convert('RGB'), mask=mask); return base
    if img.mode == 'RGBA':
        base = Image.new('RGB', img.size, (255, 255, 255)); base.paste(img, mask=img.split()[3]); return base
    return img.convert('RGB')

seen = {}
for it in items:
    x = it.get('image_xref')
    if not x or x in seen: continue
    img = to_rgb(x)
    seen[x] = img.size
    for w in SIZES:
        scale = min(1.0, w / max(img.size))      # never upscale a small original
        r = img.resize((max(1, round(img.width * scale)), max(1, round(img.height * scale))), Image.LANCZOS) if scale < 1 else img
        r.save(os.path.join(out, f'{x}-{w}.webp'), 'WEBP', quality=80, method=6)
print(len(seen), 'images written to', out)

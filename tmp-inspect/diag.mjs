import { chromium } from 'playwright';

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 390, height: 900 }, deviceScaleFactor: 1 });
  const base = 'http://127.0.0.1:5173';

  const check = async (route, width) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(base + route, { waitUntil: 'networkidle' }).catch(() => {});
    await page.waitForTimeout(800);
    const info = await page.evaluate(() => {
      const g = (sel) => {
        const el = document.querySelector(sel);
        if (!el) return null;
        const r = el.getBoundingClientRect();
        const cs = getComputedStyle(el);
        return { sel, top: Math.round(r.top), left: Math.round(r.left), width: Math.round(r.width), height: Math.round(r.height), textAlign: cs.textAlign, fontSize: cs.fontSize };
      };
      const after = (sel) => {
        const el = document.querySelector(sel);
        if (!el) return null;
        const cs = getComputedStyle(el, '::after');
        return { sel, afterContent: cs.content, afterWidth: cs.width, afterHeight: cs.height, afterTop: cs.top, afterBottom: cs.bottom, afterLeft: cs.left, afterTransform: cs.transform };
      };
      return {
        title: g('.page-hero-title'),
        desc: g('.page-hero-desc'),
        illustration: g('.track-illustration'),
        archImg: g('.px-arch-img'),
        underline: after('.page-hero-title'),
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
      };
    });
    console.log(`\n=== ${route} @ ${width}px ===`);
    console.log(JSON.stringify(info, null, 2));
  };

  await check('/events', 390);
  await check('/events', 1440);
  await check('/menu', 390);
  await check('/menu', 1440);
  await check('/', 390);
  await check('/track?code=X', 390);
  await browser.close();
})();

import { chromium } from 'playwright';

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 390, height: 900 }, deviceScaleFactor: 1 });
  const base = 'http://localhost:5173';

  const check = async (route, width) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(base + route, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.waitForTimeout(8000);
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
        return { content: cs.content, width: cs.width, height: cs.height, top: cs.top, bottom: cs.bottom, left: cs.left, transform: cs.transform };
      };
      const imgs = [...document.images].map(i => ({ src: i.src.split('/').pop(), cls: i.className, w: Math.round(i.getBoundingClientRect().width), h: Math.round(i.getBoundingClientRect().height), disp: getComputedStyle(i).display }));
      return {
        title: g('.page-hero-title'),
        desc: g('.page-hero-desc'),
        illustration: g('.track-illustration'),
        archImg: g('.px-arch-img'),
        underline: after('.page-hero-title'),
        imgs,
        overflow: document.documentElement.scrollWidth > window.innerWidth,
      };
    });
    console.log(`\n=== ${route} @ ${width}px overflow=${info.overflow} ===`);
    console.log(JSON.stringify(info, null, 2));
  };

  await check('/', 390);
  await check('/', 1440);
  await check('/events', 390);
  await check('/events', 1440);
  await check('/menu', 390);
  await check('/menu', 1440);
  await check('/track', 390);
  await check('/track', 1440);
  await browser.close();
})();

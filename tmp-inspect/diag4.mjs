import { chromium } from 'playwright';

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  await page.goto('http://localhost:5173/', { waitUntil: 'domcontentloaded', timeout: 30000 });
  await page.waitForTimeout(9000);
  const info = await page.evaluate(() => {
    const g = (sel) => {
      const el = document.querySelector(sel);
      if (!el) return null;
      const r = el.getBoundingClientRect();
      const cs = getComputedStyle(el);
      return { sel, top: Math.round(r.top), left: Math.round(r.left), width: Math.round(r.width), height: Math.round(r.height), disp: cs.display, viewable: el.dataset.viewable, tabindex: el.tabIndex, role: el.getAttribute('role') };
    };
    const imgs = [...document.images].map(i => ({ src: i.src.split('/').pop(), cls: i.className, w: Math.round(i.getBoundingClientRect().width), h: Math.round(i.getBoundingClientRect().height) }));
    return { archImg: g('.px-arch-img'), title: g('.px-hero-title'), imgs, overflow: document.documentElement.scrollWidth > window.innerWidth };
  });
  console.log(JSON.stringify(info, null, 2));
  await browser.close();
})();

import { chromium } from 'playwright';

const BASE_URL = 'http://localhost:5173';

async function main() {
  const browser = await chromium.launch();
  for (const width of [390, 1440]) {
    const context = await browser.newContext({ viewport: { width, height: 900 }, deviceScaleFactor: 1 });
    const page = await context.newPage();
    await page.goto(BASE_URL, { waitUntil: 'networkidle', timeout: 60000 });
    await page.waitForTimeout(2000);

    const info = await page.evaluate(() => {
      const canvas = document.querySelector('.px-hero-canvas');
      const hero = document.querySelector('.px-hero');
      const cs = canvas ? window.getComputedStyle(canvas) : null;
      const parentCS = hero ? window.getComputedStyle(hero) : null;
      return {
        canvasRect: canvas ? { w: Math.round(canvas.getBoundingClientRect().width), h: Math.round(canvas.getBoundingClientRect().height) } : null,
        canvasComputed: cs ? {
          position: cs.position, width: cs.width, height: cs.height,
          top: cs.top, right: cs.right, bottom: cs.bottom, left: cs.left,
          display: cs.display,
        } : null,
        heroRect: hero ? { w: Math.round(hero.getBoundingClientRect().width), h: Math.round(hero.getBoundingClientRect().height) } : null,
        heroComputed: parentCS ? { position: parentCS.position, overflow: parentCS.overflow } : null,
        // header / layout content checks
        header: !!document.querySelector('header'),
        logoImg: !!document.querySelector('img.site-brand-logo'),
        logoLink: !!document.querySelector('.site-brand') || !!document.querySelector('a[aria-label*="logo" i], .site-logo, .brand-logo'),
        navLinks: document.querySelectorAll('nav a, header a').length,
        cartIcon: !!document.querySelector('[aria-label*="cart" i], .cart-icon, .cart-button, [class*="cart"]'),
        statusPill: !!document.querySelector('.px-hero-status'),
        subline: !!document.querySelector('.px-hero-sub'),
        menuCta: !!document.querySelector('.px-btn-solid'),
        orderNowCta: !!document.querySelector('.px-btn-solid, a, button') ? Array.from(document.querySelectorAll('a, button')).some(el => /order now/i.test(el.textContent)) : false,
        scrollHint: !!document.querySelector('.px-scroll-hint'),
        archImg: !!document.querySelector('.px-arch-img'),
      };
    });
    console.log(`\n=== ${width}px ===`);
    console.log(JSON.stringify(info, null, 2));
    await context.close();
  }
  await browser.close();
}
main().catch(e => { console.error(e); process.exit(1); });

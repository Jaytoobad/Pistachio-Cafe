import { chromium } from 'playwright';

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 390, height: 900 }, deviceScaleFactor: 1 });
  const base = 'http://localhost:5173';

  const check = async (route) => {
    try {
      const res = await page.goto(base + route, { waitUntil: 'domcontentloaded', timeout: 30000 });
      await page.waitForTimeout(1500);
      const text = await page.evaluate(() => document.body.innerText);
      const title = await page.title();
      const imgs = await page.evaluate(() => [...document.images].map(i => ({ src: i.src.split('/').pop(), cls: i.className })));
      console.log(`\n=== ${route} (status ${res?.status()}, title "${title}") ===`);
      console.log('TEXT:', text.slice(0, 500));
      console.log('IMGS:', JSON.stringify(imgs.slice(0, 8)));
    } catch (e) {
      console.log(`\n=== ${route} ERROR: ${e.message} ===`);
    }
  };

  await check('/');
  await check('/events');
  await check('/menu');
  await check('/track');
  await browser.close();
})();

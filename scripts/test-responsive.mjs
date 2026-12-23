import { chromium } from 'playwright';

async function main() {
  const browser = await chromium.launch();
  const port = 5174;

  for (const width of [360, 390, 430, 768, 1024, 1440]) {
    const context = await browser.newContext({
      viewport: { width, height: 900 },
      deviceScaleFactor: 1,
    });
    const page = await context.newPage();
    const errors = [];

    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(`console: ${msg.text().slice(0, 200)}`);
    });
    page.on('pageerror', (err) => errors.push(`page: ${err.message.slice(0, 200)}`));
    page.on('requestfailed', (req) => {
      const f = req.failure();
      if (f && f.errorText !== 'net::ERR_ABORTED') {
        errors.push(`network: ${f.errorText} ${req.url().slice(0, 120)}`);
      }
    });

    try {
      await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: 'load', timeout: 30000 });
      await page.waitForTimeout(1000);

      const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
      const innerWidth = await page.evaluate(() => window.innerWidth);
      const overflow = scrollWidth > innerWidth + 1;

      const h1 = await page.locator('h1').count();
      const orderNow = await page.locator('text=Order now').count();
      const seeMenu = await page.locator('text=See the menu').count();
      const archImg = await page.locator('.px-arch-img').count();

      const canvasVisible = await page.locator('.px-hero-canvas--ready').count();

      console.log(
        `${width}px: overflow=${overflow} h1=${h1} orderNow=${orderNow} seeMenu=${seeMenu} archImg=${archImg} canvasReady=${canvasVisible} errors=${errors.length}`
      );
      for (const e of errors) console.log(`  ${e}`);
    } catch (e) {
      console.log(`${width}px: ERROR ${e.message.slice(0, 200)}`);
    } finally {
      await context.close();
    }
  }

  await browser.close();
}

main();

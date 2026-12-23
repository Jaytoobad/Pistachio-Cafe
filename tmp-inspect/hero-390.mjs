import { chromium } from 'playwright';

const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 390, height: 900 }, deviceScaleFactor: 1 });
const page = await context.newPage();
const msgs = [];
page.on('console', m => msgs.push({ type: m.type(), text: m.text() }));
await page.goto('http://localhost:5173', { waitUntil: 'networkidle', timeout: 60000 });
await page.waitForTimeout(3000);
const ready = await page.evaluate(() => {
  const c = document.querySelector('.px-hero-canvas');
  return c ? { present: true, ready: c.classList.contains('px-hero-canvas--ready'), rect: [Math.round(c.getBoundingClientRect().width), Math.round(c.getBoundingClientRect().height)] } : { present: false };
});
console.log('390px canvas state:', JSON.stringify(ready));
await page.screenshot({ path: 'C:/Users/jason/Downloads/pistachio-cafe/artifacts/hero-visual-qa/hero-390px.png', fullPage: true });
console.log('console messages:', JSON.stringify(msgs));
await context.close();
await browser.close();
console.log('DONE 390px');

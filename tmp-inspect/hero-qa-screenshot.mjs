import { chromium } from 'playwright';

const BASE_URL = 'http://localhost:5173';
const WIDTHS = [390, 430, 768, 1440];
const HEIGHT = 900;
const SCREEN_DIR = 'C:/Users/jason/Downloads/pistachio-cafe/artifacts/hero-visual-qa';

async function main() {
  const browser = await chromium.launch();
  const summary = [];

  for (const width of WIDTHS) {
    const context = await browser.newContext({
      viewport: { width, height: HEIGHT },
      deviceScaleFactor: 1,
    });
    const page = await context.newPage();

    const consoleMsgs = [];
    page.on('console', (m) => {
      consoleMsgs.push({ type: m.type(), text: m.text(), location: m.location() });
    });
    const pageErrors = [];
    page.on('pageerror', (e) => pageErrors.push(String(e.message)));
    const failedRequests = [];
    page.on('requestfailed', (r) => {
      const f = r.failure();
      failedRequests.push({ url: r.url(), reason: f ? f.errorText : 'unknown' });
    });
    const responses = [];
    page.on('response', (r) => responses.push({ url: r.url(), status: r.status() }));

    try {
      const response = await page.goto(BASE_URL, {
        waitUntil: 'domcontentloaded',
        timeout: 60000,
      });
      if (response) {
        console.log(`[${width}px] initial HTML status: ${response.status()}`);
      }
      await page.waitForLoadState('networkidle', { timeout: 30000 }).catch(() => {});
      // Give GLB loader extra time to fetch + parse
      await page.waitForTimeout(2500);

      const domInfo = await page.evaluate(() => {
        const canvas = document.querySelector('.px-hero-canvas');
        const canvasReady = canvas && canvas.classList.contains('px-hero-canvas--ready');
        const rect = canvas ? canvas.getBoundingClientRect() : null;
        const title = document.querySelector('#px-hero-title');
        const actions = document.querySelector('.px-hero-actions');
        const scrollHint = document.querySelector('.px-scroll-hint');
        const archImg = document.querySelector('.px-arch-img');
        return {
          canvasPresent: !!canvas,
          canvasReady,
          canvasRect: rect ? { w: Math.round(rect.width), h: Math.round(rect.height) } : null,
          heroTitleVisible: !!title,
          titleText: title ? title.textContent : null,
          actionsVisible: !!actions,
          scrollHintVisible: !!scrollHint,
          archImgPresent: !!archImg,
          archImgSrc: archImg ? archImg.getAttribute('src') : null,
        };
      });

      // GLB-related console messages
      const glbMsgs = consoleMsgs.filter(
        (m) =>
          /pistachio|glb|gltf|three|WebGL|fallback|procedural/i.test(m.text) ||
          m.type === 'error',
      );
      // GLB network requests
      const glbResps = responses.filter((r) => /models\/pistachio/.test(r.url));

      const screenshotPath = `${SCREEN_DIR}/hero-${width}px.png`;
      await page.screenshot({ path: screenshotPath, fullPage: true });

      summary.push({
        width,
        htmlStatus: response ? response.status() : null,
        domInfo,
        glbResponses: glbResps,
        glbConsole: glbMsgs,
        allConsoleErrors: consoleMsgs.filter((m) => m.type === 'error'),
        pageErrors,
        failedRequests: failedRequests.filter((f) => /models\/pistachio|\.glb/i.test(f.url)),
        screenshot: screenshotPath,
      });
    } catch (e) {
      summary.push({ width, error: String(e.message), screenshot: null });
    } finally {
      await context.close();
    }
  }

  await browser.close();

  console.log('\n================================================================');
  console.log('HERO VISUAL QA SUMMARY');
  console.log('================================================================\n');
  for (const s of summary) {
    console.log(`--- ${s.width}px ---`);
    if (s.error) {
      console.log(`  ERROR: ${s.error}`);
      continue;
    }
    console.log(`  HTML status: ${s.htmlStatus}`);
    console.log(`  DOM: ${JSON.stringify(s.domInfo)}`);
    console.log(`  GLB responses: ${JSON.stringify(s.glbResponses)}`);
    console.log(`  GLB/3D console messages: ${s.glbConsole.length}`);
    for (const m of s.glbConsole) {
      console.log(`    [${m.type}] ${m.text.slice(0, 200)}`);
    }
    console.log(`  All console errors: ${s.allConsoleErrors.length}`);
    for (const m of s.allConsoleErrors) {
      console.log(`    [${m.type}] ${m.text.slice(0, 200)}`);
    }
    console.log(`  Page errors: ${s.pageErrors.length}`);
    for (const e of s.pageErrors) console.log(`    ${e.slice(0, 200)}`);
    console.log(`  GLB failed requests: ${JSON.stringify(s.failedRequests)}`);
    console.log(`  Screenshot: ${s.screenshot}`);
    console.log('');
  }
}

main().catch((e) => {
  console.error('FATAL', e);
  process.exit(1);
});

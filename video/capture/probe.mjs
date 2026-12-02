// Quality probe for V4: Playwright's built-in recorder at 1920x1080.
import { chromium } from '@playwright/test';
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1, recordVideo: { dir: 'video/capture/raw', size: { width: 1920, height: 1080 } } });
const page = await ctx.newPage();
await page.goto('https://bathom-web.onrender.com/', { waitUntil: 'networkidle' });
await page.waitForTimeout(3000);
await page.mouse.wheel(0, 600);
await page.waitForTimeout(2000);
await page.screenshot({ path: 'video/capture/raw/probe-still.png' });
const v = page.video();
await ctx.close(); await browser.close();
console.log(await v.path());

// One scripted take per footage slot in docs/video/VIDEO-BRIEF.md section 12.
// `node --env-file=.env video/capture/shots.mjs s03 s04` (no args = all). Live site, live data.
import { createHmac } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { shoot, SITE } from './rec.mjs';

const BLOCKSCOUT = 'https://hsk.blockscout.com/tx/';
const SEPOLIA = 'https://eth-sepolia.blockscout.com/tx/';
const REVERT_TX = '0x2834f34bcbd6d54c4e66777d9e7b5da16fdc1879e2fb704dd1e984577ec495ab';
const HSP_TX_1200 = '0x5565b03e4c7144754a004b38c35398e95ad7c35e1211eae08429b4233c388f6f';

// The operator console session, minted the way lib/auth.ts signs it (same SESSION_SECRET as production).
function operatorCookie() {
  const payload = Buffer.from(JSON.stringify({ exp: Date.now() + 3600_000 })).toString('base64url');
  const mac = createHmac('sha256', process.env.SESSION_SECRET).update(payload).digest('base64url');
  return [{ name: 'bathom_op', value: `${payload}.${mac}`, domain: 'bathom-web.onrender.com', path: '/', httpOnly: true, secure: true, sameSite: 'Strict' }];
}

const open = async (page, url) => {
  await page.goto(url, { waitUntil: 'networkidle', timeout: 60_000 });
  await page.waitForTimeout(1200);
};

// Blockscout pages carry a third-party ad in a "Sponsored" row of the details grid: hide only that
// label cell and its value cell (re-applied, since the ad loads late). No transaction data is touched.
const noAds = (page) =>
  page.evaluate(() => {
    const hide = () => {
      for (const el of document.querySelectorAll('body *')) {
        if (el.childElementCount !== 0 || el.textContent?.trim() !== 'Sponsored') continue;
        let cell = el;
        while (cell.parentElement && cell.parentElement.childElementCount < 8) cell = cell.parentElement;
        cell.style.visibility = 'hidden';
        if (cell.nextElementSibling) cell.nextElementSibling.style.visibility = 'hidden';
      }
    };
    hide();
    setInterval(hide, 200);
  });

const shots = {
  // Hook: the 24 h echogram, held still for the designed overlay.
  s01: () => shoot('s01-trace', async (h) => {
    await open(h.page, SITE + '/');
    await h.page.getByRole('heading', { name: /liquidity by price/ }).scrollIntoViewIfNeeded();
    await h.page.mouse.wheel(0, -120);
    await h.page.waitForTimeout(800);
    await h.start();
    await h.hold(7000);
  }),

  // Hero, without: open the trade-size panel, drag to $200 sell.
  s03: () => shoot('s03-hero', async (h) => {
    await open(h.page, SITE + '/');
    await h.start();
    await h.hold(1500);
    await h.click(h.page.getByText('Try a trade size against the pool'));
    await h.hold(800);
    const slider = h.page.getByRole('slider');
    await h.move(slider);
    await h.mark('drag');
    await slider.fill('200');
    await h.hold(600);
    await h.move(h.page.getByTestId('impact'));
    await h.hold(5000);
  }),

  // Band in: the echogram with and without our position.
  s04: () => shoot('s04-band', async (h) => {
    await open(h.page, SITE + '/');
    await h.page.getByRole('heading', { name: /liquidity by price/ }).scrollIntoViewIfNeeded();
    await h.page.waitForTimeout(600);
    await h.start();
    await h.hold(1200);
    await h.click(h.page.getByRole('button', { name: 'Without', exact: true }));
    await h.hold(2500);
    await h.click(h.page.getByRole('button', { name: 'With our position' }));
    await h.hold(6000);
  }),

  // Recentre: the feed's re-mint row, then its transaction on Blockscout.
  s05: () => shoot('s05-recentre', async (h) => {
    await open(h.page, SITE + '/');
    const row = h.page.locator('ul li', { hasText: 'Re-mint after unpause' }).first();
    await row.scrollIntoViewIfNeeded();
    await h.page.mouse.wheel(0, 200);
    await h.page.waitForTimeout(600);
    await h.start();
    await h.hold(1500);
    await h.move(row);
    await h.hold(2500);
    const link = row.getByRole('link', { name: 'View transaction' });
    const href = await link.getAttribute('href');
    await h.click(link);
    await h.mark('cut');
    await open(h.page, href);
    await h.mark('loaded');
    await noAds(h.page);
    await h.hold(5000);
  }),

  // Refusal: the vault's mandate panel, then the deliberately reverted rebalance on Blockscout.
  s06: () => shoot('s06-refusal', async (h) => {
    await open(h.page, SITE + '/console/vault');
    const mandate = h.page.getByText(/Mandate/).first();
    await mandate.scrollIntoViewIfNeeded();
    await h.page.waitForTimeout(600);
    await h.start();
    await h.hold(1500);
    await h.move(mandate);
    await h.hold(4500);
    await h.mark('cut');
    await open(h.page, BLOCKSCOUT + REVERT_TX);
    await h.mark('loaded');
    await noAds(h.page);
    await h.hold(1200);
    await h.click(h.page.getByText('Show revert reason'));
    await h.hold(5000);
  }, { cookies: operatorCookie() }),

  // Client: signed terms and the client mandate.
  s07: () => shoot('s07-client', async (h) => {
    await open(h.page, SITE + '/client');
    await h.start();
    await h.hold(2000);
    await h.move(h.page.locator('dt', { hasText: 'Terms hash' }).last());
    await h.hold(2500);
    await h.move(h.page.locator('dt', { hasText: 'Hourly cap' }).last());
    await h.hold(2500);
    await h.move(h.page.locator('dt', { hasText: 'Daily cap' }).last());
    await h.hold(4000);
  }),

  // Hour rows (backup footage; the storyboard draws these rows from the recorded data).
  s08: () => shoot('s08-hour', async (h) => {
    await open(h.page, SITE + '/client');
    await h.page.getByRole('heading', { name: 'Recent payments' }).scrollIntoViewIfNeeded();
    await h.start();
    await h.hold(2000);
    await h.move(h.page.getByText('2026-12-02 12:00', { exact: true }));
    await h.hold(8000);
  }),

  // HSP: the 12:00 payment on the client page, then its transaction on Sepolia.
  s09: () => shoot('s09-hsp', async (h) => {
    await open(h.page, SITE + '/client');
    const payments = h.page.getByRole('heading', { name: 'Recent payments' });
    await payments.scrollIntoViewIfNeeded();
    await h.page.waitForTimeout(600);
    await h.start();
    await h.hold(1500);
    await h.move(h.page.getByText('2026-12-02 12:00', { exact: true }));
    await h.hold(3000);
    await h.mark('cut');
    await open(h.page, SEPOLIA + HSP_TX_1200);
    await h.mark('loaded');
    await noAds(h.page);
    await h.hold(5500);
  }),

  // Zero hour: the paused 13:00 UTC hour.
  s10: () => shoot('s10-zero', async (h) => {
    await open(h.page, SITE + '/client');
    await h.page.getByRole('heading', { name: 'Recent payments' }).scrollIntoViewIfNeeded();
    await h.start();
    await h.hold(2000);
    await h.move(h.page.getByText('2026-12-02 13:00', { exact: true }));
    await h.hold(8000);
  }),

  // Verify: a replay of the real run logged by verify-log.mjs. The 97 s wait is cut ('trim' mark, real elapsed).
  s11: () => shoot('s11-verify', async (h) => {
    const run = JSON.parse(readFileSync('video/capture/s11-verify.log.json', 'utf8'));
    const esc = (t) => t.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
    await h.page.setContent(`<html><head><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Martian+Mono:wdth,wght@100,400&display=swap"></head>
      <body style="margin:0;background:#0E2A24;color:#E8F1EC;font:400 26px/1.6 'Martian Mono',monospace;padding:72px 96px;box-sizing:border-box">
      <div id="t" style="white-space:pre-wrap;word-break:break-all"></div></body></html>`, { waitUntil: 'networkidle' });
    const t = h.page.locator('#t');
    const add = (html) => t.evaluate((el, x) => { el.innerHTML += x; }, html);
    await h.start();
    await h.hold(1000);
    await add('<span style="color:#93AFA5">$ </span>');
    for (const ch of run.cmd) { await add(esc(ch)); await h.hold(38); }
    await h.hold(500);
    await add('\n');
    await h.mark(`trim ${run.total.toFixed(1)} s`);
    await h.hold(1200);
    for (const x of run.lines) { await add(esc(x.l) + '\n'); await h.hold(350); }
    await add('<span style="color:#93AFA5">$ </span>');
    await h.mark(`exit ${run.code}`);
    await h.hold(6000);
  }),

  // Chat: the operator asks for a wider band than the mandate allows; the proposal card shows the clamp.
  s12: () => shoot('s12-chat', async (h) => {
    await open(h.page, SITE + '/console');
    await h.start();
    await h.hold(1500);
    const box = h.page.getByLabel('Message to the agent');
    await h.click(box);
    await box.pressSequentially('Widen the band to 3% on each side.', { delay: 55 });
    await h.hold(400);
    await h.mark('send');
    await box.press('Enter');
    // The page already shows "mandate"/"limit", so wait on the pending row, not on reply text.
    const waiting = h.page.getByLabel('Waiting for a reply');
    await waiting.waitFor();
    await waiting.waitFor({ state: 'detached', timeout: 45_000 });
    // Scoped: Next.js's route announcer is also role="alert".
    const err = h.page.getByRole('region', { name: 'Operator chat' }).getByRole('alert');
    if (await err.count()) throw new Error(`chat replied with an error: ${await err.innerText()}`);
    await h.mark('loaded');
    await h.hold(7000);
  }, { cookies: operatorCookie() }),
};

const want = process.argv.slice(2);
for (const [k, run] of Object.entries(shots)) if (!want.length || want.includes(k)) await run();

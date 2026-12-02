// Records one scripted browser shot for the demo video.
// Playwright's own recorder gives 25 fps VP9 that blurs text, so this grabs Chrome's screencast
// frames at 2x (3840x2160 JPEG) and rebuilds them as 30 fps constant-rate H.264 at 1920x1080.
// Each shot also writes <shot>.actions.json (t seconds from the first frame, x, y in 1920x1080 px, event)
// for the designed cursor, click marks and camera moves.
import { chromium } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';

export const SITE = 'https://bathom-web.onrender.com';
const OUT = 'video/assets/footage';

export async function shoot(name, script, { cookies = [] } = {}) {
  const raw = `video/capture/raw/${name}`;
  rmSync(raw, { recursive: true, force: true });
  mkdirSync(raw, { recursive: true });
  mkdirSync(OUT, { recursive: true });

  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 2 });
  if (cookies.length) await ctx.addCookies(cookies);
  const page = await ctx.newPage();
  const cdp = await ctx.newCDPSession(page);

  const frames = [];
  const actions = [];
  let t0 = 0;
  let mouse = { x: 960, y: 540 };
  cdp.on('Page.screencastFrame', ({ data, metadata, sessionId }) => {
    frames.push({ ts: metadata.timestamp, data });
    cdp.send('Page.screencastFrameAck', { sessionId }).catch(() => {});
  });

  const now = () => Date.now() / 1000 - t0;
  const log = (event, x = mouse.x, y = mouse.y) => actions.push({ t: +now().toFixed(3), x: Math.round(x), y: Math.round(y), event });
  const centre = async (loc) => {
    await loc.scrollIntoViewIfNeeded();
    const b = await loc.boundingBox();
    if (!b) throw new Error(`${name}: target not visible`);
    return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
  };
  const h = {
    page,
    start: async () => {
      t0 = Date.now() / 1000;
      await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 92, maxWidth: 3840, maxHeight: 2160, everyNthFrame: 1 });
      log('start');
    },
    hold: (ms) => page.waitForTimeout(ms),
    // Human pace: about 25 steps over ~400-700 ms, so the designed cursor has a path to follow.
    move: async (loc) => {
      const p = await centre(loc);
      await page.mouse.move(p.x, p.y, { steps: 28 });
      mouse = p;
      log('move');
      return p;
    },
    click: async (loc) => {
      await h.move(loc);
      await page.waitForTimeout(180);
      log('click');
      await page.mouse.down();
      await page.waitForTimeout(70);
      await page.mouse.up();
    },
    scroll: async (dy) => {
      log('scroll');
      for (let i = 0; i < 12; i++) {
        await page.mouse.wheel(0, dy / 12);
        await page.waitForTimeout(40);
      }
    },
    mark: (event) => log(event),
  };

  await script(h);
  const end = Date.now() / 1000;
  await cdp.send('Page.stopScreencast');
  await browser.close();
  if (!frames.length) throw new Error(`${name}: no frames`);

  // ffconcat with each frame held until the next one arrives; Chrome only sends frames on paint.
  const first = frames[0].ts;
  const lines = ['ffconcat version 1.0'];
  frames.forEach((f, i) => {
    const file = `f${String(i).padStart(5, '0')}.jpg`;
    writeFileSync(`${raw}/${file}`, Buffer.from(f.data, 'base64'));
    const next = i + 1 < frames.length ? frames[i + 1].ts : end;
    lines.push(`file ${file}`, `duration ${Math.max(next - f.ts, 0.001).toFixed(4)}`);
  });
  lines.push(`file f${String(frames.length - 1).padStart(5, '0')}.jpg`);
  writeFileSync(`${raw}/list.ffconcat`, lines.join('\n'));
  // actions are relative to the first frame, which is t=0 of the clip
  const shift = first - t0;
  writeFileSync(`video/capture/${name}.actions.json`, JSON.stringify(actions.map((a) => ({ ...a, t: +(a.t - shift).toFixed(3) })), null, 1));

  execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', `${raw}/list.ffconcat`,
    '-vf', 'scale=1920:1080:flags=lanczos,fps=30', '-r', '30', '-c:v', 'libx264', '-preset', 'slow', '-crf', '12',
    '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-t', (end - first).toFixed(3), `${OUT}/${name}.mp4`]);
  console.log(`${name}: ${frames.length} frames over ${(end - first).toFixed(2)} s -> ${OUT}/${name}.mp4`);
}

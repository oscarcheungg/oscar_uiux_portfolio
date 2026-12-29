/* Makes the film of Pop-up and its first frame, which are all the site has of
   it (popup.mp4 and popup-poster.webp, in public/sidequests).

   With the dev server running, from a folder that has playwright-core:

     node <here>/render.mjs poster <file.webp>
     node <here>/render.mjs frames <folder> [from] [to]
       every frame between two times (seconds), as 00000.jpg and on. Several
       can run at once on different stretches.

   Then:

     ffmpeg -framerate 60 -i %05d.jpg \
       -vf "scale=1680:1050:out_range=tv:out_color_matrix=bt709" \
       -c:v libx264 -preset slow -crf 28 -g 1200 -keyint_min 1200 \
       -colorspace bt709 -color_primaries bt709 -color_trc bt709 \
       -pix_fmt yuv420p -movflags +faststart -an popup.mp4

   scene.ts is the picture, duo.ts the phone, fold.ts how anything folds,
   dots.ts the lamps, shapes.ts and the files named after them the cities,
   script.ts what happens and when, app.ts what the app lays on the glass. */
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';

const { chromium } = createRequire(process.cwd() + '/')('playwright-core');
const HOME = (process.env.POPUP_URL ?? 'http://localhost:5173') + '/src/playground/experiments/popup/film/scene.html';
const FPS = 60;
const EXPOSURES = 64;
const [what, to, from = 0, until] = process.argv.slice(2);

const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = await browser.newPage();
await page.routeWebSocket(/.*/, () => {}); // no reloading half way through
page.on('pageerror', (e) => console.error(e.message));
await page.goto(HOME);
await page.waitForFunction(() => window.scene);
await page.evaluate(() => window.scene.open(1680, 1050));
const shot = async (t, type, quality) =>
  Buffer.from(await page.evaluate(([t, n, type, q]) => (window.scene.draw(t, n), window.scene.take(type, q)), [t, EXPOSURES, type, quality]), 'base64');

if (what === 'poster') writeFileSync(to, await shot(0, 'image/webp', 0.84));
else {
  mkdirSync(to, { recursive: true });
  const end = Number(until ?? (await page.evaluate(() => window.scene.LENGTH)));
  for (let f = Math.round(from * FPS); f < Math.round(end * FPS); f++) writeFileSync(`${to}/${String(f).padStart(5, '0')}.jpg`, await shot(f / FPS, 'image/jpeg', 0.98));
}
await browser.close();

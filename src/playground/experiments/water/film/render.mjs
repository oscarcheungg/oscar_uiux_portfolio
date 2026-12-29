/* Makes the film of Water writing and its first frame, which are all the site
   has of it (water.mp4 and water-poster.webp, in public/sidequests).

   With the dev server running, from a folder that has playwright-core:

     node <here>/render.mjs poster <file.png>
     node <here>/render.mjs frames <folder> [from] [to]
       every frame between two times (seconds), as 00000.jpg and on. Several
       can run at once on different stretches.

   Then:

     ffmpeg -framerate 60 -i %05d.jpg \
       -vf "scale=1680:1050:out_range=tv:out_color_matrix=bt709" \
       -c:v libx264 -preset slow -crf 18 -g 1200 -keyint_min 1200 \
       -colorspace bt709 -color_primaries bt709 -color_trc bt709 \
       -pix_fmt yuv420p -movflags +faststart -an water.mp4

   scene.html is the slide, glsl.ts the stone, the sun and the water, strokes.ts
   what is written and when, and soak.ts where the water goes. */
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';

const { chromium } = createRequire(process.cwd() + '/')('playwright-core');
const HOME = 'http://localhost:5173/src/playground/experiments/water/film/scene.html';
const FPS = 60;
const [what, to, from = 0, until] = process.argv.slice(2);

const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 840, height: 525 }, deviceScaleFactor: 2 });
await page.routeWebSocket(/.*/, () => {}); // no reloading half way through
page.on('pageerror', (e) => console.error(e.message));
await page.goto(HOME);
await page.waitForFunction(() => window.scene);
const draw = (t) => page.evaluate((t) => window.scene.draw((window.scene.START + t) % window.scene.LENGTH), t);

if (what === 'poster') {
  await draw(0);
  await page.screenshot({ path: to });
} else {
  mkdirSync(to, { recursive: true });
  const end = Number(until ?? (await page.evaluate(() => window.scene.LENGTH)));
  for (let f = Math.round(from * FPS); f < Math.round(end * FPS); f++) {
    await draw(f / FPS);
    await page.screenshot({ path: `${to}/${String(f).padStart(5, '0')}.jpg`, type: 'jpeg', quality: 97 });
  }
}
await browser.close();

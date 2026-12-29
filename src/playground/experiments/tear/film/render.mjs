/* Makes the still and the film of Tear, which are all the site has of it
   (tear-card.webp, tear-poster.webp and tear.mp4, in public/sidequests).

   With the dev server running, from a folder that has playwright-core:

     node <here>/render.mjs phone <here>/phone.webp
       the phone alone, from the front. Do it first, if model.ts has changed:
       it is in all the others.
     node <here>/render.mjs card <file.webp>
       the slide in the shape of a card, with the receipt torn.
     node <here>/render.mjs poster <file.webp>
       the film's first frame.
     node <here>/render.mjs frames <folder> [from] [to] [step]
       the slide as back.png, and every frame of its screen between two times
       (seconds) as 00000.png and on. Nothing outside the screen ever moves.
       Several can run at once on different stretches; each plays the app
       through from the start, so they join up exactly.

   All but `phone` come at twice their size. Then, with X:Y from at.txt:

     ffmpeg -loop 1 -framerate 60 -i back.png -framerate 60 -i %05d.png \
       -filter_complex "[0][1]overlay=X:Y:shortest=1:format=gbrp,scale=1680:1050:flags=lanczos:out_range=tv:out_color_matrix=bt709" \
       -c:v libx264 -preset veryslow -crf 21 -g 900 -keyint_min 900 \
       -colorspace bt709 -color_primaries bt709 -color_trc bt709 \
       -pix_fmt yuv420p -movflags +faststart -an tear.mp4

   app.html is the slide with its clock turned by hand, scene.html the phone
   and its lights, script.ts what happens and when. */
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';

const { chromium } = createRequire(process.cwd() + '/')('playwright-core');
const HOME = (process.env.TEAR_URL ?? 'http://localhost:5173') + '/src/playground/experiments/tear/film';
const FPS = 60;
const TORN = 6.1; // when it lies in three
const [what, to, ...rest] = process.argv.slice(2);

const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const open = async (name, options) => {
  const page = await browser.newPage(options);
  await page.routeWebSocket(/.*/, () => {}); // no reloading half way through
  page.on('console', (m) => ['error', 'warning'].includes(m.type()) && console.error(name, m.text().slice(0, 400)));
  page.on('pageerror', (e) => console.error(name, e.message));
  await page.goto(`${HOME}/${name}.html`);
  await page.waitForFunction((n) => (n === 'app' ? window.film : window.scene), name);
  return page;
};
const slide = async (width, height, scale = 2) => {
  const page = await open('app', { viewport: { width, height }, deviceScaleFactor: scale });
  await page.evaluate(() => window.film.ready());
  return page;
};
const webp = async (png, quality) => {
  const scene = await open('scene');
  writeFileSync(to, Buffer.from(await scene.evaluate(([p, q]) => window.scene.webp(p, q), [png.toString('base64'), quality]), 'base64'));
};

if (what === 'phone') {
  const scene = await open('scene');
  writeFileSync(to, Buffer.from(await scene.evaluate(() => window.scene.still(13)), 'base64'));
} else if (what === 'card') {
  const app = await slide(405, 470);
  await app.evaluate((n) => window.film.next(n), Math.round(TORN * FPS));
  await webp(await app.screenshot(), 0.9);
} else if (what === 'poster') {
  const app = await slide(1680, 1050, 1);
  await app.evaluate(() => window.film.next(1));
  await webp(await app.screenshot(), 0.84);
} else {
  const [from, until, step] = [Number(rest[0] ?? 0), Number(rest[1] ?? 12), Number(rest[2] ?? 1)];
  mkdirSync(to, { recursive: true });
  const app = await slide(1680, 1050);
  const clip = await app.evaluate(() => window.film.screen());
  let done = 0;
  for (let f = Math.round(from * FPS); f < Math.round(until * FPS); f += step) {
    await app.evaluate((n) => window.film.next(n), f + 1 - done);
    done = f + 1;
    if (f === 0) {
      await app.screenshot({ path: `${to}/back.png` });
      writeFileSync(`${to}/at.txt`, `${clip.x * 2}:${clip.y * 2}`);
    }
    await app.screenshot({ path: `${to}/${String(f).padStart(5, '0')}.png`, clip });
  }
}
await browser.close();

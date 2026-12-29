import { PEOPLE, TOTAL, money } from './bill';
import { makePainter } from './draw';
import { Face } from './Face';
import { BODY, EDGE, PIC, ROUND } from './phone';
import phone from './phone.webp';
import { LINE, NAME, SCREEN, W } from './sheet';
import { World } from './world';
import './app.css';

/* The phone and what's on it: an app with a bill in it. The paper is drawn on
   a canvas; everything else is ordinary type. The phone round it is a picture
   of the model, seen from the front, with nothing where its screen is. */

const [screenW, screenH] = [BODY.w - EDGE * 2, BODY.h - EDGE * 2];
/* An amount in two parts: the cents are set quieter. */
const cut = (cents: number) => [`$${Math.floor(cents / 100)}`, money(cents).slice(-3)];
const part = (n: number, of: number) => `${((n / of) * 100).toFixed(3)}%`;

export function Screen() {
  const [whole, cents] = cut(TOTAL);
  return (
    <span className="tear__phone" style={{ aspectRatio: `${PIC.w} / ${PIC.h}` }}>
      <span
        className="tear__drop"
        style={{
          inset: `${part((PIC.h - BODY.h) / 2, PIC.h)} ${part((PIC.w - BODY.w) / 2, PIC.w)}`,
          borderRadius: `${part(ROUND, BODY.w)} / ${part(ROUND, BODY.h)}`,
        }}
      />
      <div
        className="tear__screen"
        style={{
          left: part((PIC.w - screenW) / 2, PIC.w),
          top: part((PIC.h - screenH) / 2, PIC.h),
          width: part(screenW, PIC.w),
          height: part(screenH, PIC.h),
          borderRadius: `${part(SCREEN.r - 8, SCREEN.w)} / ${part(SCREEN.r - 8, SCREEN.h)}`,
        }}
      >
        <canvas className="tear__sheet" />
        <div className="tear__app">
          <Status />
          <div className="tear__title">
            <span>
              Friday dinner
              <small>Tax and tip shared</small>
            </span>
            <b>
              {whole}
              <small>{cents}</small>
            </b>
          </div>
          <ul className="tear__people">
            {PEOPLE.map((name, i) => (
              <li key={name}>
                <i>
                  <Face who={i} />
                </i>
                <span>
                  {name}
                  <b>
                    <em />
                    <em />
                  </b>
                </span>
              </li>
            ))}
          </ul>
          <span className="tear__home" />
        </div>
      </div>
      <img className="tear__body" src={phone} alt="" />
    </span>
  );
}

/* Fits the app to its screen, once that is on the page; what comes back
   shows how things stand. */
export function makeShow(root: HTMLElement, world: World) {
  const scale = root.clientWidth / SCREEN.w;
  root.style.setProperty('--k', String(scale));
  root.style.setProperty('--h', `${root.clientHeight / scale}px`);
  root.style.setProperty('--name', `${NAME}px`);
  const draw = makePainter(root.querySelector('canvas')!, SCREEN.w, root.clientHeight / scale, scale * Math.min(window.devicePixelRatio, 3));
  const names = [...root.querySelector('.tear__people')!.children] as HTMLElement[];
  const sums = names.map((el) => [...el.querySelectorAll('em')]);

  /* How much paper has been drawn in under a name at this height. */
  const covered = (y: number) => {
    let most = 0;
    for (const p of world.pieces) {
      const half = (LINE[p.b] - LINE[p.a]) / 2;
      const [x, off] = [(114 - (p.x - W / 2)) / 8, (half + 26 - Math.abs(p.y - y)) / 8];
      most = Math.max(most, Math.min(1, x, off));
    }
    return most;
  };

  return () => {
    draw(world);
    world.labels.forEach((label, i) => {
      const el = names[i];
      const seen = label.alpha * label.clear;
      el.style.opacity = seen.toFixed(3);
      el.style.visibility = seen ? 'visible' : 'hidden';
      if (!seen) return;
      el.style.transform = `translate(0, ${label.y.toFixed(2)}px) translate(0, -50%)`;
      el.style.setProperty('--over', covered(label.y).toFixed(2));
      el.toggleAttribute('data-aim', world.aim === i);
      // The new amount comes up once the old one has gone.
      [label.cents, label.was].forEach((cents, k) => {
        const [whole, rest] = cut(cents);
        if (sums[i][k].textContent !== whole + rest) sums[i][k].replaceChildren(whole, Object.assign(document.createElement('small'), { textContent: rest }));
        sums[i][k].style.opacity = Math.min(1, Math.max(0, (k ? 1 - label.t : label.t) * 2 - 1)).toFixed(3);
      });
    });
  };
}

function Status() {
  return (
    <div className="tear__status" aria-hidden="true">
      <span>9:41</span>
      <i />
      <svg width="79" height="14" viewBox="0 0 79 14" fill="currentColor">
        <rect x="0" y="8.5" width="3.2" height="4.5" rx="1" />
        <rect x="5" y="6" width="3.2" height="7" rx="1" />
        <rect x="10" y="3.3" width="3.2" height="9.7" rx="1" />
        <rect x="15" y="0.8" width="3.2" height="12.2" rx="1" />
        <path d="M33.6 3.3c2.4 0 4.6.9 6.3 2.5.1.1.3.1.5 0l1.2-1.3c.1-.1.1-.4 0-.5a11.6 11.6 0 0 0-16 0c-.1.1-.1.4 0 .5l1.2 1.3c.1.1.3.1.5 0a9.100 9.100 0 0 1 6.300-2.500Zm0 4.100c1.300 0 2.500.5 3.400 1.300.1.1.3.1.5 0l1.200-1.300c.1-.1.1-.4 0-.5a7.500 7.500 0 0 0-10.200 0c-.1.1-.1.4 0 .5l1.200 1.300c.2.1.4.1.5 0 .9-.8 2.100-1.300 3.400-1.300Zm2.300 2.900c.2-.2.2-.4 0-.5a3.600 3.600 0 0 0-4.600 0c-.2.1-.2.4 0 .5l2.100 2.100c.1.2.3.2.5 0l2-2.100Z" />
        <rect x="50.500" y="1" width="23" height="11.500" rx="3.600" fill="none" stroke="currentColor" strokeOpacity="0.36" />
        <rect x="52" y="2.500" width="20" height="8.500" rx="2.300" />
        <path d="M75 4.900v3.900c.8-.3 1.300-1.100 1.300-1.950S75.800 5.200 75 4.900Z" fillOpacity="0.4" />
      </svg>
    </div>
  );
}

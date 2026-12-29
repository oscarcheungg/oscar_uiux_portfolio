import { PointerEvent as ReactPointerEvent, RefObject, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { useReducedMotion } from 'framer-motion';
import { useJelly } from './music-jelly/useJelly';
import './music-widgets.css';

/* ── Music widgets ────────────────────────────────────────────────────────
   Two widgets that share one state: a player under a record, and the cover
   of what's on. Play spins the record up and plays the song's 30-second
   preview; pause lets the record run down. The record can be turned by hand,
   and the cover steps to the next song. Both are blocks of jelly, loose in
   the box they are put in: they drop in, can be picked up and thrown, and
   land on each other (music-jelly).

   The songs are real ones. Each track's cover, preview and link come from
   Apple's public song lookup (itunes.apple.com/search), copied in here by
   hand; the cover links back to the song, which is what that service asks
   of anyone showing its previews. To add a song, look it up there and copy
   artworkUrl100 (with 600x600 in place of 100x100), previewUrl and
   trackViewUrl. */

interface Track {
  title: string;
  by: string;
  cover: string;
  /* A 30-second preview. Without one the track is silent. */
  audio?: string;
  /* The song's own page. */
  link?: string;
}

const TRACKS: Track[] = [
  {
    title: '在同一片气候里相爱',
    by: '房東的貓',
    cover: 'https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/a3/c7/04/a3c70403-bdd3-5e47-e6d3-8b16f587283f/1200220467709.jpg/600x600bb.jpg',
    audio: 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/83/65/85/836585b2-e578-5e18-0d16-31e5deb7ce45/mzaf_18201950070858764914.plus.aac.p.m4a',
    link: 'https://music.apple.com/us/album/%E5%9C%A8%E5%90%8C%E4%B8%80%E7%89%87%E6%B0%94%E5%80%99%E9%87%8C%E7%9B%B8%E7%88%B1/6832802736?i=6832802737',
  },
  {
    title: 'SunShower',
    by: 'Dailog',
    cover: 'https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/c3/e8/7e/c3e87e6a-88ef-84b3-2c0c-182c522dc7a2/4896043655804.jpg/600x600bb.jpg',
    audio: 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/fe/9f/fd/fe9ffdf2-cb0a-e8a7-c3a1-df20e2636e19/mzaf_13679009041590461967.plus.aac.p.m4a',
    link: 'https://music.apple.com/us/album/sunshower-%E4%BB%8A%E5%A4%A9%E6%98%AF%E5%A4%AA%E9%98%B3%E9%9B%A8-%E6%8F%92%E6%9B%B2/6838874717?i=6838874821',
  },
  {
    title: 'Oscar',
    by: 'pH-1, Golden, BIG Naughty & Jay Park',
    cover: 'https://is1-ssl.mzstatic.com/image/thumb/Music116/v4/d2/ba/9b/d2ba9bbb-2648-4955-9d6e-c4b0b03a5f9c/888272068603_Cover.jpg/600x600bb.jpg',
    audio: 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/a1/0f/f0/a10ff04e-5468-1b33-c06f-5ae0090c102a/mzaf_9193813037563670715.plus.aac.p.m4a',
    link: 'https://music.apple.com/us/album/oscar/1606867655?i=1606868209',
  },
  {
    title: 'toxic till the end',
    by: 'ROSÉ',
    cover: 'https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/2d/14/66/2d14661b-345b-d0f3-4e86-56ef626e68aa/075679629203.jpg/600x600bb.jpg',
    audio: 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/45/15/49/451549d8-ddd7-dad4-0f3d-588a0c9d1b98/mzaf_17766988925119316702.plus.aac.p.m4a',
    link: 'https://music.apple.com/us/album/toxic-till-the-end/1771105914?i=1771105929',
  },
  {
    title: 'Cabin Fever',
    by: 'Jaden',
    cover: 'https://is1-ssl.mzstatic.com/image/thumb/Music114/v4/96/19/da/9619da38-78f2-04b7-02b1-5e741500ceac/20UMGIM68982.rgb.jpg/600x600bb.jpg',
    audio: 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/6f/16/77/6f167769-7474-e4c7-46c6-f34b3d549c58/mzaf_5427654451058180363.plus.aac.p.m4a',
    link: 'https://music.apple.com/us/album/cabin-fever/1527318651?i=1527318821',
  },
  {
    title: 'JoyRide',
    by: 'CORTIS',
    cover: 'https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/07/b1/d0/07b1d01f-eada-50a5-bdf5-f3f86b1de566/198704622366_Cover.jpg/600x600bb.jpg',
    audio: 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/49/48/a2/4948a24e-7c7c-f192-cc4a-618c6aec2d80/mzaf_2576006714810264189.plus.aac.p.m4a',
    link: 'https://music.apple.com/us/album/joyride/1832031331?i=1832031349',
  },
  {
    title: 'FALLEN ANGEL',
    by: 'JENNIE',
    cover: 'https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/27/b0/ed/27b0edf5-ec5e-fb16-0193-298a679e7a50/196874698273.jpg/600x600bb.jpg',
    audio: 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/f6/a0/47/f6a04727-61aa-8667-c20d-0d032442cb56/mzaf_13307169674419050538.plus.aac.p.m4a',
    link: 'https://music.apple.com/us/album/fallen-angel/6804046952?i=6804046959',
  },
  {
    title: 'bamsopoong',
    by: 'ILLIT',
    cover: 'https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/e4/bc/4d/e4bc4da3-0013-9949-8e54-0eede523f9d4/198704525001_Cover.jpg/600x600bb.jpg',
    audio: 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/7d/e9/d7/7de9d718-9dd1-4549-267e-6b1a650da727/mzaf_13561661188755880590.plus.aac.p.m4a',
    link: 'https://music.apple.com/us/album/bamsopoong/1817427556?i=1817427709',
  },
  {
    title: 'What You Want',
    by: 'CORTIS',
    cover: 'https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/07/b1/d0/07b1d01f-eada-50a5-bdf5-f3f86b1de566/198704622366_Cover.jpg/600x600bb.jpg',
    audio: 'https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/60/95/61/6095615d-60af-1d3c-d13d-fc061f45f0dd/mzaf_1068238861880856080.plus.aac.p.m4a',
    link: 'https://music.apple.com/us/album/what-you-want/1832031331?i=1832031341',
  },
];

/* One state for every copy on the page, so the card in the grid and the
   large one in the sheet are the same player. */
interface State {
  at: number;
  playing: boolean;
  shuffle: boolean;
  /* Which way the last step went, for the jelly to lean that way. */
  way: number;
}

let state: State = { at: 0, playing: false, shuffle: false, way: 1 };
const listeners = new Set<() => void>();

/* The covers that have been asked for so far: the one that's on and the one
   after it, so a cover is fetched a song ahead and never all of them at once. */
const seen = new Set([0, 1]);

function set(next: Partial<State>) {
  state = { ...state, ...next };
  seen.add(state.at).add((state.at + 1) % TRACKS.length);
  sound();
  listeners.forEach((tell) => tell());
}

/* The one audio element, made on the first press of play (a press is what
   lets a browser play sound at all). When a preview ends the next song
   comes on; one that fails to load just stays silent. */
let audio: HTMLAudioElement | null = null;

function sound() {
  const src = TRACKS[state.at].audio;
  if (!state.playing || !src) {
    audio?.pause();
    return;
  }
  if (!audio) {
    audio = new Audio();
    audio.preload = 'auto';
    audio.volume = 0.7;
    audio.addEventListener('ended', () => {
      if (TRACKS.length > 1) step(1);
      else audio?.play().catch(() => {});
    });
  }
  if (audio.src !== src) audio.src = src;
  audio.play().catch(() => {});
}

/* How many copies of the widgets are on the page. When the last one goes
   (the visitor has left the page), the music stops with it. */
let copies = 0;

function subscribe(tell: () => void) {
  listeners.add(tell);
  return () => {
    listeners.delete(tell);
  };
}

/* Forward on shuffle is any other track; back is always the one before. */
function step(by: number) {
  const n = TRACKS.length;
  if (state.shuffle && by > 0 && n > 1) {
    const hop = 1 + Math.floor(Math.random() * (n - 1));
    set({ at: (state.at + hop) % n, way: 1 });
  } else {
    set({ at: (state.at + by + n) % n, way: by });
  }
}

/* The covers, lying on top of each other with the one that's on showing.
   Used three times: the player's ground, the record's label, the cover. */
function Covers({ at }: { at: number }) {
  return (
    <>
      {TRACKS.map((t, k) => seen.has(k) && <img key={t.title} src={t.cover} alt="" width={600} height={600} draggable={false} data-on={k === at || undefined} />)}
    </>
  );
}

/* Degrees a second at speed: a turn every 2.4 seconds, slower than a real
   33, so the cover on the label can still be read. */
const CRUISE = 150;
/* How quickly the record reaches speed or runs down, in seconds. */
const SETTLE = 0.7;

const angleAt = (el: HTMLElement, e: { clientX: number; clientY: number }) => {
  const b = el.getBoundingClientRect();
  return (Math.atan2(e.clientY - (b.top + b.height / 2), e.clientX - (b.left + b.width / 2)) * 180) / Math.PI;
};

/* The record. It turns on its own while playing and follows the pointer
   while held; let go and it keeps what speed the hand gave it, then settles
   back to its own. */
function Record({ at, playing, awake }: { at: number; playing: boolean; awake: boolean }) {
  const reduce = useReducedMotion();
  const root = useRef<HTMLDivElement>(null);
  const disc = useRef<HTMLDivElement>(null);
  const spin = useRef({ angle: 0, speed: 0, held: false, last: 0, frame: 0, t: 0 });
  const target = playing && !reduce ? CRUISE : 0;
  const want = useRef(target);
  want.current = target;

  const run = () => {
    const s = spin.current;
    if (s.frame) return;
    s.t = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - s.t) / 1000);
      s.t = now;
      if (!s.held) {
        s.speed += (want.current - s.speed) * (1 - Math.exp(-dt / SETTLE));
        s.angle += s.speed * dt;
      }
      if (disc.current) disc.current.style.rotate = `${s.angle.toFixed(2)}deg`;
      // At rest, with nothing asking it to turn: stop counting frames.
      if (!s.held && want.current === 0 && Math.abs(s.speed) < 0.4) {
        s.speed = 0;
        s.frame = 0;
        return;
      }
      s.frame = requestAnimationFrame(tick);
    };
    s.frame = requestAnimationFrame(tick);
  };

  const rest = () => {
    cancelAnimationFrame(spin.current.frame);
    spin.current.frame = 0;
  };

  // Off screen, or behind the sheet, it waits.
  useEffect(() => {
    if (awake && (target !== 0 || spin.current.speed !== 0)) run();
    if (!awake) rest();
    return rest;
  }, [awake, target]);

  const hold = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    const s = spin.current;
    e.currentTarget.setPointerCapture(e.pointerId);
    s.held = true;
    root.current!.dataset.held = '';
    s.speed = 0;
    s.last = angleAt(e.currentTarget, e);
    s.t = performance.now();
    run();
  };

  const turn = (e: ReactPointerEvent<HTMLDivElement>) => {
    const s = spin.current;
    if (!s.held) return;
    const a = angleAt(e.currentTarget, e);
    // The short way round, so crossing the top doesn't jump a full turn.
    const by = ((a - s.last + 540) % 360) - 180;
    const now = performance.now();
    const dt = Math.max(0.008, (now - s.t) / 1000);
    s.last = a;
    s.angle += by;
    // A running average of the hand's speed, for when it lets go.
    s.speed = s.speed * 0.6 + (by / dt) * 0.4;
  };

  const release = () => {
    const s = spin.current;
    if (!s.held) return;
    s.held = false;
    delete root.current!.dataset.held;
    s.speed = Math.max(-900, Math.min(900, s.speed));
    s.t = performance.now();
    run();
  };

  return (
    <div
      className="mw-record"
      data-sound="off"
      ref={root}
      onPointerDown={hold}
      onPointerMove={turn}
      onPointerUp={release}
      onPointerCancel={release}
      aria-hidden="true"
    >
      <div className="mw-record__disc" ref={disc}>
        <span className="mw-record__label">
          <Covers at={at} />
        </span>
      </div>
      {/* The light on the vinyl stays where it is while the record turns. */}
      <span className="mw-record__sheen" />
    </div>
  );
}

const ICON = { width: 24, height: 24, viewBox: '0 0 24 24', 'aria-hidden': true } as const;

const Previous = () => (
  <svg {...ICON}>
    <path d="M18.5 6.2v11.6L9.6 12z" fill="currentColor" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
    <path d="M6 5.6v12.8" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
  </svg>
);

const Next = () => (
  <svg {...ICON}>
    <path d="M5.5 6.2v11.6L14.4 12z" fill="currentColor" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
    <path d="M18 5.6v12.8" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
  </svg>
);

const Play = () => (
  <svg {...ICON}>
    <path d="M8.2 5.6v12.8L18.6 12z" fill="currentColor" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
  </svg>
);

const Pause = () => (
  <svg {...ICON}>
    <path d="M8.4 5.8v12.4M15.6 5.8v12.4" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
  </svg>
);

/* Tabler's arrows-shuffle, like the rest of the site's icons. */
const Shuffle = () => (
  <svg {...ICON} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M18 4l3 3l-3 3" />
    <path d="M18 20l3 -3l-3 -3" />
    <path d="M3 7h3a5 5 0 0 1 5 5a5 5 0 0 0 5 5h5" />
    <path d="M21 7h-5a4.978 4.978 0 0 0 -3 1m-4 8a4.984 4.984 0 0 1 -3 1h-3" />
  </svg>
);

/* Tabler's external-link. */
const Out = () => (
  <svg {...ICON} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 6h-6a2 2 0 0 0 -2 2v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2 -2v-6" />
    <path d="M11 13l9 -9" />
    <path d="M15 4h5v5" />
  </svg>
);

/* On screen: from when a good part of the box is, until none of it is. The
   last word counts, since a busy page may report several changes at once. */
function useInView(ref: RefObject<HTMLElement>) {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const watch = new IntersectionObserver(
      (seen) => {
        const now = seen[seen.length - 1].intersectionRatio;
        setVisible((was) => now >= 0.35 || (was && now > 0));
      },
      { threshold: [0, 0.35] },
    );
    watch.observe(ref.current!);
    return () => watch.disconnect();
  }, [ref]);
  return visible;
}

/* `still` holds everything where it is, without changing what's playing: the
   grid's copy while the opened one is up. The box fills whatever it is put
   in, and lets the pointer through wherever there is no widget. */
export function MusicWidgets({ still = false }: { still?: boolean }) {
  const { at, playing, shuffle, way } = useSyncExternalStore(subscribe, () => state);
  const root = useRef<HTMLDivElement>(null);
  const visible = useInView(root);
  const plain = !!useReducedMotion();
  const track = TRACKS[at];
  const awake = visible && !still;

  useJelly(root, { song: track, way, playing, shuffle, awake, plain });

  useEffect(() => {
    copies += 1;
    return () => {
      copies -= 1;
      if (copies === 0 && state.playing) set({ playing: false });
    };
  }, []);

  return (
    <div className="mw" ref={root} data-playing={playing || undefined}>
      <section className="mw-widget mw-player" aria-label="Music player">
        <div className="mw-face">
          {/* The cover of what's on, out of focus, as if behind the glass. */}
          <span className="mw-glass" aria-hidden="true">
            <Covers at={at} />
          </span>
          <Record at={at} playing={playing} awake={awake} />

          <p className="mw-words mw-now" aria-live="polite">
            <span className="mw-now__title" key={track.title}>
              {track.title}
            </span>
            <span className="mw-now__by">{track.by}</span>
          </p>

          <div className="mw-keys">
            <button type="button" className="mw-key" data-sign="previous" aria-label="Previous track" onClick={() => step(-1)}>
              <Previous />
            </button>
            <button type="button" className="mw-key" data-sign={playing ? 'pause' : 'play'} aria-label={playing ? 'Pause' : 'Play'} onClick={() => set({ playing: !playing })}>
              {playing ? <Pause /> : <Play />}
            </button>
            <button type="button" className="mw-key" data-sign="next" aria-label="Next track" onClick={() => step(1)}>
              <Next />
            </button>
            <button type="button" className="mw-key" data-sign="shuffle" aria-label="Shuffle" aria-pressed={shuffle} onClick={() => set({ shuffle: !shuffle })}>
              <Shuffle />
            </button>
          </div>
        </div>
      </section>

      {/* The cover of what's on. Pressing it moves to the next song; its
          name is a link to the song itself. */}
      <section className="mw-widget mw-cover" aria-label="Now playing">
        <div className="mw-face">
          <button type="button" className="mw-cover__next" aria-label="Next track" onClick={() => step(1)}>
            <Covers at={at} />
            <span className="mw-cover__shade" />
          </button>
          <p className="mw-words mw-cover__words">
            {track.link ? (
              <a className="mw-now__title" key={track.title} href={track.link} target="_blank" rel="noreferrer" draggable={false} aria-label={`${track.title} by ${track.by}, on Apple Music`}>
                <span>{track.title}</span>
                <Out />
              </a>
            ) : (
              <span className="mw-now__title" key={track.title}>
                {track.title}
              </span>
            )}
            <span className="mw-now__by">{track.by}</span>
          </p>
          {/* Three bars that move while it plays. */}
          <span className="mw-bars" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
        </div>
      </section>
    </div>
  );
}

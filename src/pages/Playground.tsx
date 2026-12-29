import { CSSProperties, MouseEvent as ReactMouseEvent, PointerEvent as ReactPointerEvent, ReactNode, Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { BackToWork } from '../components/CaseStudy';
import { GlassScreen } from '../components/ProjectCover';
import { play } from '../home/sound';
import { useNearView } from '../lib/media';
import { usePrefs } from '../lib/prefs';
import { Desk, DeskCard } from '../playground/Desk';
import { Gallery, Slide } from '../playground/Gallery';
import { LayoutToggle } from '../playground/LayoutToggle';
import { Stage } from '../playground/Stage';
import { EXPERIMENTS as READY } from '../playground/experiments';
import { DRAFTS } from '../playground/experiments/drafts';
import { groundOf } from '../playground/grounds';
import { Mode, Span } from '../playground/layout';
import { Experiment, Film } from '../playground/types';
import { MusicWidgets } from './MusicWidgets';
import { PhotoPanels } from './PhotoPanels';
import './playground.css';
import '../playground/desk.css';

/* The orb draws with three.js, which only loads once the orb is on its way
   onto the screen. */
const DynamicParticles = lazy(() => import('../vendor/DynamicParticles.js'));

/* Playground: what I make when it isn't the main quest. Cards in a grid (or,
   once Freeform is back, lying on a desk to be pushed around), and nothing
   else: no headings, no captions. A card's name and kind show on
   a pair of glass chips when you point at it, and clicking it opens it on
   the stage, with a few words about it.

   Two kinds of card. The experiments are live pieces, each in its own folder
   (src/playground/experiments). The pieces below are finished work; one can
   be a collection (photos and vlogs, a product and its film), and on the stage
   the set scrolls sideways. */

interface Item {
  /* A photo, a picture of a product, a video, a phone screen, the photos
     and vlogs in their panels, the live orb, or the music widgets. */
  type: 'photo' | 'shot' | 'video' | 'screen' | 'wall' | 'orb' | 'music';
  src: string;
  poster?: string;
  w: number;
  h: number;
  alt: string;
  /* What it's called in a collection. */
  name?: string;
}

interface Piece {
  id: string;
  name: string;
  kind: string;
  /* The words under it, a paragraph each. */
  text: string[];
  link?: { href: string; label: string };
  /* The card it gets in the grid: two columns, one, or half a row. */
  span: Span;
  items: Item[];
}

/* What the right-hand chip says of anything designed or coded, experiments
   included; the videos and photos say what they are. */
const CONCEPT = 'Concept';

/* The order the grid takes everything in, experiments among the rest; one not
   named here goes last. A row has one loud or moving piece and quiet ones
   beside it. The spans add up so that every row is full, and every
   other row is laid out from the right (see layout.ts). */
const ORDER = ['brightwill', 'tear', 'sundial', 'glove', 'music', 'photos', 'cadence', 'water', 'popup', 'orb', 'bape'];
const placeOf = (id: string) => ORDER.indexOf(id) + 1 || ORDER.length + 1;

const PIECES: Piece[] = [
  {
    id: 'brightwill',
    name: 'Brightwill',
    kind: 'Shipped',
    text: [
      'Something that me and my friends are currently working on. With more people turning to AI for recommendations, we were curious how businesses could get a better sense of what these models were actually saying about them. Brightwill does this by asking ChatGPT, Claude, and Gemini questions their customers might ask, and giving them a breakdown of how often they come up and what they could improve.',
    ],
    link: { href: 'https://brightwill.ai/', label: 'brightwill.ai' },
    span: 'wide',
    items: [
      {
        type: 'shot',
        src: '/sidequests/brightwill-dashboard.webp',
        w: 1800,
        h: 1241,
        alt: 'The Brightwill report for a restaurant: how visible it is on Claude, Gemini and ChatGPT, and a table of its competitors',
        name: 'Dashboard',
      },
      {
        type: 'video',
        src: '/sidequests/brightwill.mp4',
        poster: '/sidequests/brightwill-poster.jpg',
        w: 1920,
        h: 1080,
        alt: 'The Brightwill promo video',
        name: 'Promo video',
      },
    ],
  },
  {
    id: 'orb',
    name: 'Orb',
    kind: CONCEPT,
    text: [
      'A little particle experiment with my old logo that used to live on the homepage of my portfolio. Made using a particle component in Framer, with a bit of tweaking to how the particles move and disperse around your cursor.',
    ],
    span: 'unit',
    items: [
      {
        type: 'orb',
        src: '/frame1.png',
        w: 3,
        h: 2,
        alt: 'A round cloud of magenta and violet particles that scatters around the pointer',
      },
    ],
  },
  {
    id: 'bape',
    name: 'BAPE',
    kind: CONCEPT,
    text: [
      'Bape is my favorite streetwear brand and I noticed that they never had an app. I explored a visual design for the mobile shopping experience. All the screens are handmade in Figma playing around with the direction and layout of the home and product detail screens.',
    ],
    span: 'unit',
    items: [
      {
        type: 'screen',
        src: '/sidequests/bape-home.webp',
        w: 800,
        h: 1733,
        alt: 'The app’s home screen: a campaign photo, new arrivals and the collection',
      },
      {
        type: 'screen',
        src: '/sidequests/bape-item.webp',
        w: 800,
        h: 1930,
        alt: 'A product page for a T-shirt, with color, size and quantity',
      },
    ],
  },
  {
    id: 'photos',
    name: 'Photography and vlogging',
    kind: '6 photos, 3 vlogs',
    text: [
      'I dabble in a bit of photography and vlogging outside of design. It has allowed me to explore more of my creative side through capturing the little moments in life.',
    ],
    span: 'full',
    items: [{ type: 'wall', src: 'wall', w: 3, h: 2, alt: 'Six photos and three travel vlogs in a row of slim panels, one of them open' }],
  },
  {
    id: 'music',
    name: 'Music widgets',
    kind: CONCEPT,
    text: [
      'I wanted to play around with soft body physics and thought it would be fun to make a couple of music widgets out of jelly. Each widget is essentially a grid of little weights that pull each other back into place as you move them around.',
      'You can throw them around, squish them, spin the record, and listen to snippets of some of the music I have been enjoying lately.',
    ],
    span: 'unit',
    items: [
      {
        type: 'music',
        src: 'music',
        w: 3,
        h: 2,
        alt: 'A music player under a record, beside the cover of the track that is on',
      },
    ],
  },
];

/* App screens wear the case study covers' glass edge. Each is measured at one
   height, a phone's, so screens side by side get the same rim. */
const phone = ({ w, h }: Item) => ({ w: (852 * w) / h, h: 852, r: 43 });
/* The widths of a row of them, rims and all, over their height. */
const sumOf = (items: Item[]) => items.reduce((sum, it) => sum + (phone(it).w + 20) / (852 + 20), 0);

/* The orb: the old homepage's particle cloud, sampled from my old logo
   (frame1.png), which swells and scatters around the pointer. The settings
   are the old homepage's, with the camera closer so it fills more of a card,
   and a slight answer to the pointer: it parts a little, and closes. Props go
   in complete groups (see DynamicParticles.js). */
function Orb({ still }: { still: boolean }) {
  return (
    <Suspense fallback={null}>
      <DynamicParticles
        editorPreview={!still}
        appearance={{
          logoImage: '/frame1.png',
          useOriginalColors: true,
          color1: '#FFFFFF',
          color2: '#8F8F8F',
          particleDensity: 16,
          particleSize: 1.1,
          volumeDepth: 2,
          bevel: 1,
          logoScale: 9,
          cameraDistance: 4.2,
        }}
        interaction={{
          enableRotation: false,
          rotationSpeed: 0,
          mouseRadius: 130,
          mouseForce: 13,
        }}
        lighting={{ lightColor: '#FFFFFF', shadowColor: '#D6C7F5' }}
        behavior={{ animationSpeed: 4, noiseAmplitude: 5 }}
        style={{ width: '100%', height: '100%', touchAction: 'pan-y', cursor: 'inherit' }}
      />
    </Suspense>
  );
}

/* What a piece looks like on its card. `live` is on while it may move. */
function Face({ piece, live }: { piece: Piece; live: boolean }) {
  const reduce = useReducedMotion();
  const { items } = piece;
  const [first] = items;
  const { type } = first;

  return (
    <span
      className="sq-frame"
      data-type={type}
      // Worked on the card itself.
      data-hands-on={type === 'music' || WORKED.includes(type) || undefined}
      style={type === 'screen' ? ({ '--sum': sumOf(items) } as CSSProperties) : ({ '--r': first.w / first.h } as CSSProperties)}
    >
      {type === 'orb' ? (
        live && <Orb still={!!reduce} />
      ) : type === 'music' ? (
        <MusicWidgets still={!live} />
      ) : type === 'wall' ? (
        <PhotoPanels awake={live} />
      ) : type === 'screen' ? (
        items.map((it) => (
          <span key={it.src} className="sq-screen">
            <GlassScreen src={it.src} alt="" decorative frame={phone(it)} className="h-full" />
          </span>
        ))
      ) : (
        <img src={first.src} alt="" width={first.w} height={first.h} draggable={false} />
      )}
    </span>
  );
}

/* The finished pieces that are worked right on their card. (So are the music
   widgets, but there a click is theirs too.) */
const WORKED: Item['type'][] = ['orb', 'wall'];

/* A card: a button the size of it, what it shows, and its two chips. The
   button lies over the face, or under it where the face is worked by hand:
   there a click still opens the card, and a drag is the piece's own. */
function Tile({ name, chip, type, ground, hint, worked = false, onOpen, children }: {
  name: string;
  chip: string;
  type: string;
  ground?: string;
  hint: boolean;
  worked?: boolean;
  onOpen: () => void;
  children: ReactNode;
}) {
  const from = useRef({ x: 0, y: 0 });
  const hands = worked && {
    'data-worked': '',
    'data-cursor': '',
    'data-sound': 'silent-press',
    onPointerDown: (e: ReactPointerEvent) => {
      from.current = { x: e.clientX, y: e.clientY };
    },
    onClick: (e: ReactMouseEvent) => {
      if ((e.target as Element).closest('button')) return;
      if (Math.hypot(e.clientX - from.current.x, e.clientY - from.current.y) < 5) onOpen();
    },
  };
  return (
    <div
      className="sq-tile"
      data-type={type}
      style={{ background: ground }}
      {...hands}
    >
      <button
        type="button"
        className="sq-tile__open"
        data-card-open=""
        data-sound="silent-press"
        // The dot that stands in for the pointer says so.
        data-cursor={hint ? 'Drag' : undefined}
        aria-label={`${name}, ${chip}`}
        aria-describedby="desk-help"
        aria-haspopup="dialog"
        onClick={onOpen}
      />
      {children}
      <span className="sq-chip sq-chip--name" aria-hidden="true">
        {name}
      </span>
      <span className="sq-chip sq-chip--kind" aria-hidden="true">
        {chip}
      </span>
    </div>
  );
}

interface PieceCardProps {
  piece: Piece;
  /* The stage is open: the desk holds still behind it. */
  still: boolean;
  hint: boolean;
  onOpen: () => void;
}

function PieceCard({ piece, still, hint, onOpen }: PieceCardProps) {
  const ref = useRef<HTMLDivElement>(null);
  const { near, visible } = useNearView(ref, 0.5);
  const { items } = piece;

  return (
    <div ref={ref} className="sq-card">
      <Tile name={piece.name} chip={piece.kind} type={items[0].type} ground={useGround(piece.id)} hint={hint} worked={WORKED.includes(items[0].type)} onOpen={onOpen}>
        <Face piece={piece} live={near && visible && !still} />
      </Tile>
    </div>
  );
}

function ExperimentCard({ experiment, still, hint, onOpen }: { experiment: Experiment; still: boolean; hint: boolean; onOpen: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const { near, visible } = useNearView(ref, 0.5);
  const { Preview } = experiment;
  return (
    <div ref={ref} className="sq-card">
      <Tile name={experiment.name} chip={CONCEPT} type="experiment" ground={useGround(experiment.id)} hint={hint} worked={experiment.worked} onOpen={onOpen}>
        <span className="sq-live" data-hands-on={experiment.worked || undefined}>{near && <Preview awake={visible && !still} />}</span>
      </Tile>
    </div>
  );
}

function useGround(id: string) {
  return groundOf(id, usePrefs().lights);
}

/* What the stage says under a piece. */
function Words({ name, text, link }: { name: string; text: string[]; link?: Piece['link'] }) {
  return (
    <div className="sq-words">
      <h2>{name}</h2>
      {text.map((p) => (
        <p key={p}>{p}</p>
      ))}
      {link && (
        <p>
          Check out the product at{' '}
          <a href={link.href} target="_blank" rel="noreferrer">
            {link.label}
          </a>
          .
        </p>
      )}
    </div>
  );
}

/* A video on the stage: it plays by itself while it is the one in the middle,
   and a press holds it. A demo (`bare`) can't be held: it only plays, except
   for anyone who asked for less motion, who starts it. None has any sound. */
function StageVideo({ src, poster, w, h, alt, on, bare, broad }: { src: string; poster?: string; w: number; h: number; alt: string; on: boolean; bare?: boolean; broad?: boolean }) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLVideoElement>(null);
  const [held, setHeld] = useState(!!reduce);
  const playing = on && !held;

  useEffect(() => {
    const v = ref.current!;
    if (playing) v.play().catch(() => {});
    else v.pause();
  }, [playing]);

  const film = <video ref={ref} src={src} poster={poster} width={w} height={h} muted loop playsInline preload="auto" aria-hidden="true" />;

  if (bare && !reduce)
    return (
      <div className="sq-video" data-bare data-broad={broad || undefined} role="img" aria-label={alt}>
        {film}
      </div>
    );
  return (
    <button type="button" className="sq-video" data-bare={bare || undefined} data-broad={broad || undefined} data-sound="off" aria-label={`${alt}. ${held ? 'Play' : 'Pause'}`} onClick={() => setHeld(!held)}>
      {film}
      <span className="sq-video__sign" data-shown={held || undefined} aria-hidden="true">
        <svg viewBox="0 0 24 24" width="24" height="24">
          <path d="M8.2 5.6v12.8L18.6 12z" fill="currentColor" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
        </svg>
      </span>
    </button>
  );
}

const filmSlide = (film: Film): Slide => ({
  key: 'film',
  label: 'Demo',
  render: (on) => <StageVideo {...film} on={on} bare />,
});

function ExperimentWork({ experiment }: { experiment: Experiment }) {
  const { Full, film } = experiment;
  // A piece with a film is seen in it; any other is live.
  const slide: Slide = film
    ? filmSlide(film)
    : {
        key: 'live',
        label: experiment.name,
        render: () => (
          <Suspense fallback={null}>
            <div className="sq-arrive">{Full && <Full />}</div>
          </Suspense>
        ),
      };
  return (
    <>
      <Gallery slides={[slide]} ground={useGround(experiment.id)} />
      <Words name={experiment.name} text={experiment.text} />
    </>
  );
}

/* A piece of finished work on the stage. App screens are shown together, as
   on their card; any other collection is a row of slides. */
function PieceWork({ piece }: { piece: Piece }) {
  const reduce = useReducedMotion();
  const [at, setAt] = useState(0);
  const { items } = piece;
  const shown = items[0].type === 'screen' ? items.slice(0, 1) : items;

  const slides = shown.map<Slide>((item) => ({
    key: item.src,
    label: item.name ?? piece.name,
    render: (on) => (
      <div
        className="sq-media"
        data-type={item.type}
        style={{ '--r': item.w / item.h, '--sum': item.type === 'screen' ? sumOf(items) : undefined } as CSSProperties}
      >
        {item.type === 'orb' ? (
          <Orb still={!!reduce} />
        ) : item.type === 'music' ? (
          <MusicWidgets />
        ) : item.type === 'wall' ? (
          <PhotoPanels awake={on} open />
        ) : item.type === 'video' ? (
          <StageVideo {...item} on={on} />
        ) : item.type === 'screen' ? (
          items.map((it) => (
            <span key={it.src} className="sq-screen">
              <GlassScreen src={it.src} alt={it.alt} frame={phone(it)} className="h-full" />
            </span>
          ))
        ) : (
          <img src={item.src} alt={item.alt} width={item.w} height={item.h} draggable={false} />
        )}
      </div>
    ),
  }));

  return (
    <>
      <Gallery slides={slides} ground={useGround(piece.id)} at={at} onAt={setAt} />
      <Words name={piece.name} text={piece.text} link={piece.link} />
    </>
  );
}

/* Freeform is set aside for now: the page is the grid, with no toggle. Turn
   this on to bring both back. */
const FREEFORM: boolean = false;

const EXPERIMENTS = [...READY, ...DRAFTS];

/* The desk is as the visitor left it, for as long as they are on the site. */
let lastMode: Mode = FREEFORM ? 'freeform' : 'organized';

export function Playground() {
  const { sound } = usePrefs();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const [mode, setMode] = useState<Mode>(lastMode);
  const [fresh, setFresh] = useState(0);
  const [moved, setMoved] = useState(false);

  /* What is open is in the address (/playground?open=cadence), so a piece can
     be linked to and the browser's Back closes it. `shown` stays a moment
     longer, while the sheet goes away. */
  const wanted = params.get('open');
  const known = wanted !== null && [...EXPERIMENTS, ...PIECES].some((p) => p.id === wanted);
  const open = known ? wanted : null;
  const [shown, setShown] = useState(open);
  if (open && open !== shown) setShown(open);
  const opened = useRef(false);

  const close = useCallback(() => {
    // Back where it was opened from, or, if it was linked to, just closed.
    if (opened.current) navigate(-1);
    else setParams({}, { replace: true });
    opened.current = false;
  }, [navigate, setParams]);

  const still = shown !== null;
  const experiment = EXPERIMENTS.find((p) => p.id === shown);
  const piece = PIECES.find((p) => p.id === shown);

  const cards = useMemo<DeskCard[]>(() => {
    const show = (id: string) => {
      if (sound) play('open');
      opened.current = true;
      setParams({ open: id });
    };
    return [
      ...EXPERIMENTS.map((x) => ({
        id: x.id,
        span: x.span ?? ('unit' as const),
        render: (hint: boolean) => <ExperimentCard experiment={x} still={still} hint={hint} onOpen={() => show(x.id)} />,
      })),
      ...PIECES.map((p) => ({
        id: p.id,
        span: p.span,
        render: (hint: boolean) => (
          <PieceCard
            hint={hint}
            piece={p}
            still={still}
            onOpen={() => show(p.id)}
          />
        ),
      })),
    ].sort((a, z) => placeOf(a.id) - placeOf(z.id));
  }, [still, sound, setParams]);

  return (
    <div className="cs-page playground">
      <BackToWork className="sq-back" />

      <main>
        <h1 className="sr-only">Playground</h1>
        {FREEFORM && (
          <div className="desk-bar">
            <LayoutToggle
              mode={mode}
              onMode={(m) => {
                lastMode = m;
                setMode(m);
              }}
            />
            {/* Only once there is something to put back. */}
            <button type="button" className="desk-reset" data-shown={(moved && mode === 'freeform') || undefined} disabled={!moved || mode !== 'freeform'} onClick={() => setFresh((n) => n + 1)}>
              Reset
            </button>
          </div>
        )}
        <Desk cards={cards} mode={mode} fresh={fresh} onMoved={setMoved} />
      </main>

      {(experiment || piece) && (
        <Stage key={shown} label={(experiment ?? piece)!.name} open={open === shown} onClose={close} onClosed={() => setShown(null)}>
          {experiment ? <ExperimentWork experiment={experiment} /> : <PieceWork piece={piece!} />}
        </Stage>
      )}
    </div>
  );
}

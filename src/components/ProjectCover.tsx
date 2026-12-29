/**
 * The cover artwork a project is known by: its prototype screens floating on
 * the project's own painted ground.
 *
 * One definition serves both places it appears — the homepage grid, where the
 * ground fades in under the cursor, and the top of the case study, where it is
 * simply the cover.
 */
import { Glass } from './Glass';

export interface ProjectCoverArt {
  /* Company or product — the caption's heading on a card. */
  client: string;
  /* Discipline and year, shown as two chips wherever the project appears. */
  meta: string;
  /* A single screen, centred. */
  screen?: string;
  /* Two screens staggered diagonally, each running off an opposite edge. */
  screenPair?: { top: string; bottom: string };
  /* Landscape artwork (a website rather than a phone) — sized by width. */
  wide?: boolean;
  /* The screen's own size and corner radius, as drawn in Figma. The glass edge
     around it is measured against these. */
  frame: { w: number; h: number; r: number };
  /* Flat tint the tile shifts to on hover, behind the painted ground. */
  tint: string;
  /* Any CSS background — gradient or image — the screens sit on. */
  art: string;
}

export const COVERS: Record<string, ProjectCoverArt> = {
  '8451': {
    client: '84.51°',
    meta: 'Internship 2026',
    screen: '/8451NewCover.svg',
    frame: { w: 1512, h: 949, r: 30 },
    wide: true,
    tint: '#DCE6F2',
    art: "url('/covers/8451.jpg') center/cover",
  },
  wigo: {
    client: 'Wigo',
    meta: 'Mobile 2026',
    screen: '/wigoNewCover.svg',
    frame: { w: 393, h: 857, r: 45 },
    tint: '#E1E7F1',
    /* A watercolour lake: sky, hills and two sailboats. */
    art: "url('/covers/wigo.jpg') center/cover",
  },
  centible: {
    client: 'Centible',
    meta: 'iOS 2025',
    screen: '/centibleNewCover.svg',
    frame: { w: 393, h: 857, r: 50 },
    tint: '#F2DCE5',
    art: "url('/covers/centible.jpg') center/cover",
  },
  spotify: {
    client: 'Spotify',
    meta: 'Concept 2026',
    screenPair: { top: '/spotifyBottomHalf.svg', bottom: '/spotifyTopHalf.svg' },
    frame: { w: 393, h: 847.232, r: 57.892 },
    tint: '#D7EEF3',
    art: "url('/covers/spotify.jpg') center/cover",
  },
  bite: {
    client: 'Bite',
    meta: 'Mobile 2025',
    screen: '/biteNewCover.svg',
    frame: { w: 393, h: 847.232, r: 50 },
    tint: '#D9ECFA',
    art: "url('/covers/bite.jpg') center/cover",
  },
  goldendragon: {
    client: 'Golden Dragon',
    meta: 'Website 2025',
    screen: '/gdNewCover.svg',
    frame: { w: 1280, h: 832, r: 50 },
    wide: true,
    tint: '#F6E6D2',
    art: "url('/covers/goldendragon.jpg') center/cover",
  },
};

/* The discipline and year, split off the meta string on its last space so a
   two-word discipline still chips correctly. Rendered identically on the
   homepage card and at the top of the case study. */
export function ProjectTags({ meta, className = '' }: { meta: string; className?: string }) {
  const words = meta.split(' ');
  const tags = [words.slice(0, -1).join(' '), words[words.length - 1]];

  return (
    <div className={`flex shrink-0 gap-1 ${className}`}>
      {tags.map((tag) => (
        <span
          key={tag}
          className="whitespace-nowrap rounded bg-neutral-900/[0.05] px-1.5 py-0.5 font-label text-[11px] text-neutral-900/45"
        >
          {tag}
        </span>
      ))}
    </div>
  );
}

/* Each screen sits in a liquid-glass edge, the same one as in the Figma
   covers: a see-through rim, 10 units wide on the screen's own scale, that
   blurs the painted ground behind it. The rim is a box around the screen, so
   it keeps its proportion at any size. Styles are `.cover-glass` in
   index.css. */
const RIM = 10;
const pct = (n: number, of: number) => `${((n / of) * 100).toFixed(3)}%`;

export function GlassScreen({
  src,
  alt,
  frame,
  className = '',
  decorative = false,
}: {
  src: string;
  alt: string;
  frame: ProjectCoverArt['frame'];
  className?: string;
  decorative?: boolean;
}) {
  const W = frame.w + RIM * 2;
  const H = frame.h + RIM * 2;

  return (
    <span
      className={`cover-glass ${className}`}
      style={{
        aspectRatio: `${W} / ${H}`,
        borderRadius: `${pct(frame.r + RIM, W)} / ${pct(frame.r + RIM, H)}`,
      }}
    >
      <img
        src={src}
        alt={decorative ? '' : alt}
        aria-hidden={decorative || undefined}
        className="cover-glass__screen"
        style={{
          left: pct(RIM, W),
          top: pct(RIM, H),
          width: pct(frame.w, W),
          height: pct(frame.h, H),
          borderRadius: `${pct(frame.r, frame.w)} / ${pct(frame.r, frame.h)}`,
        }}
        loading="lazy"
        decoding="async"
      />
      <Glass white frost={10} />
    </span>
  );
}

interface ProjectCoverProps {
  cover: ProjectCoverArt;
  /* Alt text for the screens — omitted inside a card that already has one. */
  alt?: string;
  /* On a card the ground waits for the cursor; on a case study it is simply
     there. */
  showArt?: boolean;
  /* Whether the screens lift with the card's hover. */
  lift?: boolean;
  /* Screens on a plain neutral ground: no painted artwork and no hover tint. */
  neutral?: boolean;
  className?: string;
}

export function ProjectCover({
  cover,
  alt = '',
  showArt = false,
  lift = true,
  neutral = false,
  className = '',
}: ProjectCoverProps) {
  const tint = neutral ? undefined : ({ '--screen-hover': cover.tint } as React.CSSProperties);
  const art = !neutral && cover.art && (
    <span
      aria-hidden="true"
      /* Long, gently-eased fade so the artwork drifts up rather than
         switching on. */
      className={`absolute inset-0 transition-opacity duration-[750ms] ease-[cubic-bezier(0.33,0,0.2,1)] ${
        showArt ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
      }`}
      style={{ background: cover.art }}
    />
  );

  const liftClass = lift ? 'transition-transform duration-500 ease-out group-hover:-translate-y-1.5' : '';

  if (cover.screenPair) {
    /* Upper screen hangs off the top-right, lower off the bottom-left, so each
       is cropped by an opposite edge and they overlap through the middle. */
    return (
      <div
        className={`screen-tile absolute inset-0 overflow-hidden ${className}`}
        style={tint}
      >
        {art}
        <GlassScreen
          src={cover.screenPair.top}
          alt={alt}
          frame={cover.frame}
          className={`!absolute right-[8%] bottom-[52%] w-[46%] z-10 ${liftClass}`}
        />
        <GlassScreen
          src={cover.screenPair.bottom}
          alt=""
          decorative
          frame={cover.frame}
          className={`!absolute left-[7%] top-[50%] w-[46%] z-10 ${liftClass}`}
        />
      </div>
    );
  }

  /* Flex centring keeps `transform` free for the hover lift. */
  return (
    <div
      className={`screen-tile absolute inset-0 flex items-center justify-center ${className}`}
      style={tint}
    >
      {art}
      <GlassScreen
        src={cover.screen!}
        alt={alt}
        frame={cover.frame}
        /* the edge keeps the screen above the painted ground */
        className={`${liftClass} ${cover.wide ? 'w-[86%]' : 'h-[84%]'}`}
      />
    </div>
  );
}

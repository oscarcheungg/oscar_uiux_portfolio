import type { CSSProperties, ReactNode } from 'react';
import { Quote } from 'lucide-react';
import { LazyVideo } from '../lib/media';
import { Glass } from './Glass';
import './case-study-showcase.css';

/* ── Showcase blocks for visual-first case studies ─────────────────────────
   Opt-in building blocks for a case study page that wears the
   `cs-page--showcase` class (see case-study-showcase.css). They sit inside a
   regular <CaseStudySection>, so the section ruler, the image viewer and the
   lights-off palette keep working.

   Product UI sits straight on the page as a cutout, or on a stage when a set
   has to look even. Screens get a hairline. The homepage's glass marks what
   a skimmer should stop at; video frames are its white version. */

type Size = [width: number, height: number];

/* The opening paragraph: the one thing a skimmer should read. */
export function ShowcaseLead({ children }: { children: ReactNode }) {
  return <p className="sc-lead">{children}</p>;
}

/* An ordinary paragraph, held to the reading width. */
export function ShowcaseText({ children }: { children: ReactNode }) {
  return <p className="sc-text">{children}</p>;
}

/* The section's question or takeaway, on the homepage's frosted glass. */
export function ShowcaseGlass({ children, note }: { children: ReactNode; note?: ReactNode }) {
  return (
    <div className="sc-glass sc-statement">
      <p className="sc-statement__text">{children}</p>
      {note && <p className="sc-statement__note">{note}</p>}
      <Glass />
    </div>
  );
}

/* Something a person said, with where it came from underneath. It supports the
   point above it, so it stays smaller than a heading and has no box. Wrap the
   part that matters in <strong>. */
export function ShowcaseQuote({ source, children }: { source: string; children: ReactNode }) {
  return (
    <figure className="sc-quote">
      <Quote className="sc-quote__mark" size={16} strokeWidth={1.75} aria-hidden="true" />
      <blockquote>{children}</blockquote>
      <figcaption>{source}</figcaption>
    </figure>
  );
}

/* One image with a short caption. `look` says how it meets the page:
   `bare` for artwork with its own transparent edge, `screen` for a
   screenshot that needs a hairline, `cutout` for a piece of product UI. */
export function ShowcaseImage({
  src,
  alt,
  size,
  look = 'bare',
  maxWidth,
  label,
  caption,
  zoomable = false,
  pan = false,
}: {
  src: string;
  alt: string;
  size: Size;
  look?: 'bare' | 'screen' | 'cutout';
  maxWidth?: number;
  label?: string;
  caption?: ReactNode;
  zoomable?: boolean;
  /* On a phone, keep this image at a readable size and let it scroll
     sideways, for wide diagrams with text in them. Wide zoomable images do
     this on their own, since the viewer has no room to enlarge on a phone.
     A number sets how wide it stays, for one with small type. */
  pan?: boolean | number;
}) {
  const aspect = size[0] / size[1];
  const pans = Boolean(pan) || (zoomable && aspect >= 1.4);
  // Wide enough to stand about 300px tall, and never under 680.
  const panWidth =
    typeof pan === 'number' ? pan : Math.round(Math.max(680, Math.min(size[0], 300 * aspect)));

  return (
    <figure className="sc-figure" style={maxWidth ? { maxWidth } : undefined}>
      <div
        className={`sc-figure__media sc-figure__media--${look}`}
        data-pan={pans || undefined}
        style={pans ? ({ '--pan-w': `${panWidth}px` } as CSSProperties) : undefined}
      >
        <img
          src={src}
          alt={alt}
          width={size[0]}
          height={size[1]}
          loading="lazy"
          decoding="async"
          data-zoomable={zoomable || undefined}
        />
      </div>
      {pans && (
        <p className="sc-pan-hint" aria-hidden="true">
          Swipe sideways to see it all
        </p>
      )}
      {(label || caption) && (
        <figcaption className="sc-caption">
          {label && <span className="sc-caption__label">{label}</span>}
          {caption}
        </figcaption>
      )}
    </figure>
  );
}

/* Product UI centred on a glass stage. Every stage in a row is the same size,
   whatever the shape of the UI on it. */
export function ShowcaseStage({
  src,
  alt,
  size,
  maxWidth,
  label,
  caption,
}: {
  src: string;
  alt: string;
  size: Size;
  maxWidth?: number;
  label?: string;
  caption?: ReactNode;
}) {
  return (
    <figure className="sc-figure sc-stage">
      <div className="sc-glass sc-stage__surface">
        <div className="sc-figure__media--cutout sc-stage__ui" style={maxWidth ? { maxWidth } : undefined}>
          <img src={src} alt={alt} width={size[0]} height={size[1]} loading="lazy" decoding="async" />
        </div>
        <Glass />
      </div>
      {(label || caption) && (
        <figcaption className="sc-caption">
          {label && <span className="sc-caption__label">{label}</span>}
          {caption}
        </figcaption>
      )}
    </figure>
  );
}

/* A product walkthrough, in a white glass bezel. The only block that may run
   wider than the column, and only on large windows. */
export function ShowcaseVideo({ src, label, caption }: { src: string; label: string; caption: ReactNode }) {
  return (
    <figure className="sc-figure sc-figure--wide">
      <div className="sc-glass sc-glass--white sc-bezel">
        <LazyVideo src={src} aria-label={label} autoPlay loop muted playsInline />
        <Glass white />
      </div>
      <figcaption className="sc-caption">{caption}</figcaption>
    </figure>
  );
}

/* A short block of text beside a visual. `flip` puts the visual on the left;
   `even` splits the column in half instead of favouring the visual. Stacks,
   text first, when the column is narrow. */
export function ShowcaseSplit({
  text,
  media,
  flip = false,
  even = false,
  align = 'center',
}: {
  text: ReactNode;
  media: ReactNode;
  flip?: boolean;
  even?: boolean;
  align?: 'center' | 'start';
}) {
  return (
    <div className="sc-split" data-flip={flip || undefined} data-even={even || undefined} data-align={align}>
      <div className="sc-split__text">{text}</div>
      <div className="sc-split__media">{media}</div>
    </div>
  );
}

/* Short facts, one per line: a term on the left, a sentence on the right.
   An item can carry a quote under its sentence. `glass` sets the list on one
   pane. */
export function ShowcaseRows({
  items,
  glass = false,
}: {
  items: { term: string; body: ReactNode; quote?: { text: ReactNode; source: string } }[];
  glass?: boolean;
}) {
  return (
    <dl className={glass ? 'sc-rows sc-glass sc-pane' : 'sc-rows'}>
      {items.map((item) => (
        <div key={item.term} className="sc-rows__row">
          <dt>{item.term}</dt>
          <dd>
            {item.body}
            {item.quote && <ShowcaseQuote source={item.quote.source}>{item.quote.text}</ShowcaseQuote>}
          </dd>
        </div>
      ))}
      {glass && <Glass />}
    </dl>
  );
}

/* A heading and a sentence, repeated side by side (or stacked). `level` keeps
   the heading order right: 3 directly under a section, 4 under an h3. `glass`
   joins the notes into one pane. */
export function ShowcaseNotes({
  items,
  columns = 1,
  level = 4,
  glass = false,
}: {
  items: { title: string; body: ReactNode }[];
  columns?: 1 | 2 | 3 | 4;
  level?: 3 | 4;
  glass?: boolean;
}) {
  const Title = level === 3 ? 'h3' : 'h4';
  return (
    <div className={glass ? 'sc-notes sc-glass sc-pane' : 'sc-notes'} data-columns={columns}>
      {items.map((item) => (
        <div key={item.title}>
          <Title className="sc-notes__title">{item.title}</Title>
          <p>{item.body}</p>
        </div>
      ))}
      {glass && <Glass />}
    </div>
  );
}

/* A smaller heading inside a section, with an optional sentence. */
export function ShowcaseHeading({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="sc-heading">
      <h3 className="sc-heading__title">{title}</h3>
      {children && <p className="sc-text">{children}</p>}
    </div>
  );
}

/* What we learned and what I did about it, on a pane of glass. On its own
   between two steps it runs the full width, in two halves. */
export function ShowcaseWhy({ learned, did }: { learned: ReactNode; did: ReactNode }) {
  return (
    <dl className="sc-decision__why sc-glass sc-pane">
      <div>
        <dt>What we learned</dt>
        <dd>{learned}</dd>
      </div>
      <div>
        <dt>What I did</dt>
        <dd>{did}</dd>
      </div>
      <Glass />
    </dl>
  );
}

/* One design decision: the call and the question behind it, with the reasoning
   beside them. Leave `learned` and `did` out when the reasoning only makes
   sense later, and place a ShowcaseWhy there. With `media` the whole decision
   is centred instead, with the picture underneath, unless `centered` is false. */
export function ShowcaseDecision({
  title,
  question,
  text,
  learned,
  did,
  media,
  centered = true,
  children,
}: {
  title: string;
  question?: string;
  text?: ReactNode;
  learned?: ReactNode;
  did?: ReactNode;
  media?: ReactNode;
  centered?: boolean;
  children?: ReactNode;
}) {
  return (
    <div className="sc-decision" data-centered={media && centered ? true : undefined}>
      <div className="sc-decision__intro">
        <div className="sc-decision__head">
          <h3 className="sc-heading__title">{title}</h3>
          {question && <p className="sc-decision__question">{question}</p>}
          {text && <p className="sc-text sc-decision__text">{text}</p>}
        </div>
        {learned && did && <ShowcaseWhy learned={learned} did={did} />}
      </div>
      {media && <div className="sc-decision__media">{media}</div>}
      {children}
    </div>
  );
}

/* A step inside a decision: a small heading, a sentence, then the evidence. */
export function ShowcaseStep({ title, text, children }: { title: string; text?: ReactNode; children: ReactNode }) {
  return (
    <div className="sc-step">
      <h4 className="sc-step__title">{title}</h4>
      {text && <p className="sc-text">{text}</p>}
      <div className="sc-step__body">{children}</div>
    </div>
  );
}

/* Cutouts side by side, all at the same scale. */
export function ShowcaseRow({ columns, swipe = false, children }: { columns: 2 | 3; swipe?: boolean; children: ReactNode }) {
  return (
    <div className="sc-row" data-swipe={swipe || undefined} style={{ '--sc-n': columns } as CSSProperties}>
      {children}
    </div>
  );
}

/* A phone screen in motion. It starts from the top once half of it is on
   screen, and stops when it leaves. Phones take turns, so only one plays at
   a time. `framed` is for a recording that already has the
   handset drawn in: its corners are clipped to the handset's outline. A bare
   screen recording gets a rounded edge and a hairline instead. `ratio` is the
   recording's own width / height, so the page holds its place before it
   loads. A `title` and sentence can sit underneath. */
export function ShowcasePhone({
  src,
  label,
  ratio,
  framed = false,
  corner,
  maxWidth = 280,
  title,
  caption,
}: {
  src: string;
  label: string;
  ratio: Size;
  framed?: boolean;
  /* The handset's own corner, as a CSS border-radius, when it differs. */
  corner?: string;
  maxWidth?: number;
  title?: string;
  caption?: ReactNode;
}) {
  return (
    <figure className="sc-figure sc-phone" style={{ '--phone-w': `${maxWidth}px` } as CSSProperties}>
      <div
        className={framed ? 'sc-phone__screen sc-phone__screen--framed' : 'sc-phone__screen'}
        style={{ aspectRatio: `${ratio[0]} / ${ratio[1]}`, borderRadius: corner }}
      >
        <LazyVideo src={src} aria-label={label} autoPlay loop muted playsInline playAt={0.5} solo />
      </div>
      {(title || caption) && (
        <figcaption className="sc-phone__caption">
          {title && <span className="sc-phone__title">{title}</span>}
          {caption && <span className="sc-phone__text">{caption}</span>}
        </figcaption>
      )}
    </figure>
  );
}

/* One flow of a prototype: what it does on the left, the phone playing it
   on the right. Several in a row are read one at a time, top to bottom. */
export function ShowcaseFlow({
  title,
  children,
  maxWidth = 300,
  ...phone
}: {
  title: string;
  children: ReactNode;
  src: string;
  label: string;
  ratio: Size;
  framed?: boolean;
  corner?: string;
  maxWidth?: number;
}) {
  return (
    <div className="sc-split sc-flow" data-even>
      <div className="sc-split__text">
        <h3 className="sc-heading__title">{title}</h3>
        {typeof children === 'string' ? <p className="sc-text">{children}</p> : children}
      </div>
      <div className="sc-split__media sc-flow__media">
        <ShowcasePhone maxWidth={maxWidth} {...phone} />
      </div>
    </div>
  );
}

/* A few numbers that carry a finding or a result. Each has the figure, what
   it counts, and optionally what it meant. `highlight` puts one on glass. */
export function ShowcaseStats({
  items,
  highlight,
}: {
  items: { value: string; label: string; body?: ReactNode }[];
  highlight?: number;
}) {
  return (
    <dl
      className="sc-stats"
      data-plain={highlight === undefined || undefined}
      style={{ '--sc-n': items.length } as CSSProperties}
    >
      {items.map((item, i) => (
        <div key={item.label} className={i === highlight ? 'sc-stats__item sc-glass' : 'sc-stats__item'}>
          <dt>
            <span className="sc-stats__value">{item.value}</span>
            <span className="sc-stats__label">{item.label}</span>
          </dt>
          {item.body && <dd>{item.body}</dd>}
          {i === highlight && <Glass />}
        </div>
      ))}
    </dl>
  );
}

/* The same screen before and after, side by side and labeled. */
export function ShowcaseCompare({
  before,
  after,
  labels = ['Before', 'After'],
}: {
  before: { src: string; alt: string; size: Size; look?: 'bare' | 'screen' | 'cutout' };
  after: { src: string; alt: string; size: Size; look?: 'bare' | 'screen' | 'cutout' };
  labels?: [string, string];
}) {
  return (
    <div className="sc-compare">
      {[before, after].map((shot, i) => (
        <figure key={shot.src} className="sc-figure sc-compare__side">
          <figcaption className="sc-compare__tag" data-after={i === 1 || undefined}>
            {labels[i]}
          </figcaption>
          <div className={`sc-figure__media sc-figure__media--${shot.look ?? 'bare'}`}>
            <img
              src={shot.src}
              alt={shot.alt}
              width={shot.size[0]}
              height={shot.size[1]}
              loading="lazy"
              decoding="async"
              data-zoomable
            />
          </div>
        </figure>
      ))}
    </div>
  );
}

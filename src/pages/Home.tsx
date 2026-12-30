import { CSSProperties, ReactNode, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { isPlainClick, navigateWithTransition } from '../lib/pageTransition';
import { usePrefs } from '../lib/prefs';
import { CAN_HOVER, HANDHELD, PHONE, useMediaQuery } from '../lib/useMediaQuery';
import { TopBar } from '../components/TopBar';
import { PROFILE, WORK } from '../home/config';
import { RoleLine } from '../home/RoleLine';
import { WorkCovers } from '../home/WorkCovers';
import { WorkPeek, useWorkPeek } from '../home/WorkPeek';
import { Ocean } from '../home/Ocean';
import { Glass } from '../components/Glass';
import '../home/home.css';

/* How far down the page it was when something on it was last pressed. */
let leftAt = 0;

/* The landing page never scrolls: while it's open the document is pinned.
   Nothing on it is ever scaled down to fit — the spacing tightens on
   shorter windows instead (see home.css), and the two index sections make
   room for each other (see Home's toggleFold). */
function useLockedPage() {
  useEffect(() => {
    const root = document.documentElement;
    root.classList.add('home-locked');
    // A phone does scroll, past the covers: back from another page, it is
    // where it was left. Anywhere else, or on a first visit, it is the top.
    const phone = window.matchMedia(PHONE).matches;
    window.scrollTo({ top: phone ? leftAt : 0, behavior: 'instant' });
    return () => root.classList.remove('home-locked');
  }, []);
}

/* A section of the index that opens and closes from its label, closed to
   begin with. The label spans the column: the words on the left; a count of
   what's inside and a folder at the right that opens with the section. Opening
   cascades the rows in one after another. A closed list is inert, so its
   links leave the tab order too. */
function Fold({
  id,
  label,
  count,
  open,
  onToggle,
  children,
}: {
  id: string;
  label: string;
  count: number;
  open: boolean;
  onToggle: () => void;
  children: ReactNode;
}) {
  const body = useRef<HTMLDivElement>(null);
  /* The glass shows while the label is hovered or the section is open (see
     .fold in home.css). Only then does it picture the pond on every frame,
     so the koi pass behind it; it goes on a moment longer, until it has
     faded out. */
  const [hovered, setHovered] = useState(false);
  const shown = open || hovered;
  const [live, setLive] = useState(shown);
  useEffect(() => {
    if (shown) return setLive(true);
    const t = window.setTimeout(() => setLive(false), 300);
    return () => window.clearTimeout(t);
  }, [shown]);

  // React 18 doesn't know the inert attribute, so it's set directly.
  useEffect(() => {
    body.current?.toggleAttribute('inert', !open);
  }, [open]);

  return (
    <div className="fold" data-open={open} data-fold={id}>
      {/* Always in place, so it can fade both ways. */}
      <Glass live={live} />
      <h2>
        <button
          type="button"
          className="fold__toggle"
          aria-expanded={open}
          aria-controls={id}
          // The sound for what this press is about to do.
          data-sound={open ? 'close' : 'open'}
          onClick={onToggle}
          onPointerEnter={() => setHovered(true)}
          onPointerLeave={() => setHovered(false)}
        >
          <span>{label}</span>
          <span className="fold__end">
            <span className="fold__count" aria-hidden="true">
              {String(count).padStart(2, '0')}
            </span>
            <span className="fold__icon" aria-hidden="true">
              <img className="fold__glyph fold__glyph--closed" src="/home/icons/folder.svg" alt="" width={24} height={24} />
              <img className="fold__glyph fold__glyph--open" src="/home/icons/folder-open.svg" alt="" width={24} height={24} />
            </span>
          </span>
        </button>
      </h2>
      <div className="fold__body" id={id} ref={body}>
        <div className="fold__inner">
          <ul className="index__list">{children}</ul>
        </div>
      </div>
    </div>
  );
}


/* My photo. Hovered, it gets the same Figma-style selection as "Product
   Designer" in the role line (see RoleLine): a blue frame, four handles
   popping in one after another, and a badge with the photo's real size. */
function Portrait() {
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState('96 × 96');

  const measure = () => {
    const r = ref.current?.getBoundingClientRect();
    if (r) setSize(`${Math.round(r.width)} × ${Math.round(r.height)}`);
  };

  return (
    <div ref={ref} className="portrait" onMouseEnter={measure}>
      <img className="home__photo" src="/home/profile-film.jpg" alt="Oscar Cheung" width={96} height={96} />
      <span className="role__frame" aria-hidden="true">
        <i className="role__handle" style={{ '--n': 0 } as CSSProperties} />
        <i className="role__handle" style={{ '--n': 1 } as CSSProperties} />
        <i className="role__handle" style={{ '--n': 2 } as CSSProperties} />
        <i className="role__handle" style={{ '--n': 3 } as CSSProperties} />
        <span className="role__size">{size}</span>
      </span>
    </div>
  );
}

/* Would the left column fit in the window with these sections open? Lays
   the column out once, without transitions and at its natural height, in
   the proposed state, reads its height, and puts everything back — all
   before the browser paints, so nothing flickers. */
function fitsWith(side: HTMLElement, open: Record<string, boolean>) {
  // Phones and tablets scroll (see home.css), so everything always fits.
  if (window.matchMedia('(max-width: 1023px)').matches) return true;
  const folds = [...side.querySelectorAll<HTMLElement>('[data-fold]')];
  const before = folds.map((f) => f.dataset.open);
  side.classList.add('home__side--measuring');
  folds.forEach((f) => (f.dataset.open = String(!!open[f.dataset.fold!])));
  const needed = side.getBoundingClientRect().top + side.offsetHeight;
  folds.forEach((f, i) => (f.dataset.open = before[i]));
  // Lay out the real state once more, still without transitions, before
  // switching them back on. Otherwise the browser takes the measured (open)
  // layout as the starting point and the opening that follows has nothing
  // to animate from — it would just snap open.
  void side.offsetHeight;
  side.classList.remove('home__side--measuring');
  return needed <= window.innerHeight;
}

/* Current direction: who I am, the work, what's beyond it and how to reach me
   down the left; sound, lighting and the place and time up top. The page fits
   the window and doesn't scroll. */
export function Home() {
  const { sound, lights } = usePrefs();
  const side = useRef<HTMLElement>(null);
  const { peek, show: showPeek, hide: hidePeek } = useWorkPeek();
  const navigate = useNavigate();
  useLockedPage();
  /* The pond needs room: the koi swim beside the column. On a phone the
     column is the whole screen, so they would swim through the text. The
     hover previews on the two links need a pointer, and one of them is a
     half-megabyte clip. */
  const phone = useMediaQuery(PHONE);
  const canHover = useMediaQuery(CAN_HOVER);

  /* Which index sections are open. Both can be, when the window is tall
     enough to show everything at its real size; when it isn't, opening one
     closes the other rather than shrinking text or letting the page scroll. */
  /* A phone can't hover, so there is no preview card to tease the work, and
     the page scrolls: the lists start open there, one tap closer to a case
     study, About and the Playground. (A phone has the covers themselves in
     place of the first list, below Elsewhere; see WorkCovers.) */
  const [openFolds, setOpenFolds] = useState<Record<string, boolean>>(() => {
    const handheld = window.matchMedia(HANDHELD).matches;
    return { 'selected-work': handheld, 'beyond-work': handheld };
  });
  const lastOpened = useRef<string | null>(null);
  const toggleFold = (id: string) => {
    const opening = !openFolds[id];
    const next = { ...openFolds, [id]: opening };
    if (opening) {
      lastOpened.current = id;
      if (side.current && !fitsWith(side.current, next)) {
        for (const other of Object.keys(next)) if (other !== id) next[other] = false;
      }
    }
    setOpenFolds(next);
  };

  // If the window is made shorter while both are open and they no longer
  // fit, keep only the one opened last.
  useEffect(() => {
    const onResize = () => {
      setOpenFolds((current) => {
        const openIds = Object.keys(current).filter((k) => current[k]);
        if (openIds.length < 2 || !side.current || fitsWith(side.current, current)) return current;
        const keep = lastOpened.current ?? openIds[openIds.length - 1];
        return Object.fromEntries(Object.keys(current).map((k) => [k, k === keep]));
      });
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  return (
    <div className="home" id="top" data-theme={lights ? 'light' : 'dark'} onClickCapture={() => (leftAt = window.scrollY)}>
      {!phone && <Ocean night={!lights} sound={sound} />}
      <TopBar />

      <aside className="home__side" ref={side}>
        <Portrait />

        <section className="intro" aria-label="About">
          <div className="intro__identity">
            <h1 className="intro__name">{PROFILE.name}</h1>
            <RoleLine />
          </div>
          <div className="intro__body">
            <p>I design interfaces and interactions that make everyday experiences feel simpler and more enjoyable.</p>
            <p>
              Currently, growing a design community with{' '}
              <a className="intro__link" href="https://www.figma.com" target="_blank" rel="noreferrer">
                @Figma
                {canHover && (
                  <span className="intro__preview" aria-hidden="true">
                    <img src="/home/figvid.webp" alt="" width={640} height={480} />
                  </span>
                )}
              </a>
              , and studying computer science and information science{' '}
              <a className="intro__link" href="https://www.unc.edu" target="_blank" rel="noreferrer">
                @UNC-Chapel Hill.
                {canHover && (
                  <span className="intro__preview" aria-hidden="true">
                    <img src="/home/unc-campus.jpg" alt="" width={640} height={480} />
                  </span>
                )}
              </a>
            </p>
          </div>
        </section>

        <nav className="index" aria-label="Site">
          {!phone && (
            <Fold
              id="selected-work"
              label="Selected works"
              count={WORK.length}
              open={!!openFolds['selected-work']}
              onToggle={() => toggleFold('selected-work')}
            >
              {WORK.map((item, i) => (
                <li key={item.slug} style={{ '--i': i } as CSSProperties}>
                  <Link
                    to={item.link}
                    className="index__row"
                    onMouseEnter={(e) => showPeek(item, e.currentTarget)}
                    onMouseLeave={hidePeek}
                    onClick={(e) => {
                      if (!isPlainClick(e)) return;
                      e.preventDefault();
                      // The preview card, if it's showing, grows into the cover.
                      const card = document.querySelector<HTMLElement>('.work-peek[data-on="true"]');
                      navigateWithTransition(() => navigate(item.link), { shared: card });
                    }}
                  >
                    <span className="index__name">{item.cover.client}</span>
                    <span className="index__meta">{item.blurb}</span>
                    <span className="index__year">{item.year}</span>
                  </Link>
                </li>
              ))}
            </Fold>
          )}

          <Fold
            id="beyond-work"
            label="Elsewhere"
            count={2}
            open={!!openFolds['beyond-work']}
            onToggle={() => toggleFold('beyond-work')}
          >
            <li style={{ '--i': 0 } as CSSProperties}>
              <Link
                to="/about"
                className="index__row"
                onClick={(e) => {
                  if (!isPlainClick(e)) return;
                  e.preventDefault();
                  navigateWithTransition(() => navigate('/about'));
                }}
              >
                <span className="index__name">About</span>
              </Link>
            </li>
            <li style={{ '--i': 1 } as CSSProperties}>
              <Link
                to="/playground"
                className="index__row"
                onClick={(e) => {
                  if (!isPlainClick(e)) return;
                  e.preventDefault();
                  navigateWithTransition(() => navigate('/playground'));
                }}
              >
                <span className="index__name">Playground</span>
              </Link>
            </li>
          </Fold>

          {phone && (
            <WorkCovers
              onOpen={(item, cover) => navigateWithTransition(() => navigate(item.link), { shared: cover })}
            />
          )}
        </nav>

        <section className="contact" aria-label="Contact">
          <h2 className="contact__label">Connect with me</h2>
          <div className="contact__links">
            <a className="chip" href={`mailto:${PROFILE.email}`}>
              <Glass press=".chip" />
              <img src="/home/icons/mail.svg" alt="" width={24} height={24} />
              {PROFILE.email}
            </a>
          </div>
          <div className="contact__links">
            <a className="chip chip--icon" href={PROFILE.resume} target="_blank" rel="noreferrer" aria-label="Résumé (PDF)">
              <Glass press=".chip" />
              <img src="/home/icons/file.svg" alt="" width={24} height={24} />
            </a>
            <a className="chip chip--icon" href={PROFILE.instagram} target="_blank" rel="noreferrer" aria-label="Instagram">
              <Glass press=".chip" />
              <img src="/home/icons/brand-instagram.svg" alt="" width={24} height={24} />
            </a>
            <a className="chip chip--icon" href={PROFILE.linkedin} target="_blank" rel="noreferrer" aria-label="LinkedIn">
              <Glass press=".chip" />
              <img src="/home/icons/brand-linkedin.svg" alt="" width={24} height={24} />
            </a>
            {PROFILE.x && (
              <a className="chip chip--icon" href={PROFILE.x} target="_blank" rel="noreferrer" aria-label="X">
                <Glass press=".chip" />
                <img src="/home/icons/brand-x.svg" alt="" width={24} height={24} />
              </a>
            )}
          </div>
        </section>
      </aside>


      <WorkPeek peek={peek} />
    </div>
  );
}

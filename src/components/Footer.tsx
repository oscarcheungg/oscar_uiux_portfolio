import { useEffect, useRef, useState } from 'react';
import { AsciiOcean } from '../vendor/ascii-sharks/react';
import { PROFILE } from '../home/config';
import { usePrefs } from '../lib/prefs';
import { PHONE, useMediaQuery } from '../lib/useMediaQuery';
import './footer.css';

/* The footer: the bottom of the page fills with one even light blue, the
   homepage's glass blue turned up. Its top edge has no line. It is a soft
   horizon that creeps up and down a little, each stretch of it on its own
   slow clock, the way an aurora's edge does. The colour never changes;
   only where the edge sits. Along the bottom, the copyright and the ways
   to reach me.

   In the blue, faintly, the homepage pond's water: the same blue glyphs
   trail behind the pointer and settle. Nothing else moves in it, and
   phones leave it out.

   The edge is a row of soft crests in the same blue (see footer.css). They
   only move while the footer is on screen, and not at all for reduced
   motion. */

const LINKS = [
  { label: 'Email', href: `mailto:${PROFILE.email}` },
  { label: 'LinkedIn', href: PROFILE.linkedin },
  { label: 'Instagram', href: PROFILE.instagram },
  { label: 'X', href: PROFILE.x },
];

// How many crests make up the edge; footer.css places and times each one.
const CRESTS = 7;

export function Footer() {
  const { lights } = usePrefs();
  const theme = lights ? 'light' : 'dark';
  const phone = useMediaQuery(PHONE);
  const el = useRef<HTMLElement>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const node = el.current;
    if (!node) return;
    const io = new IntersectionObserver(([entry]) => setSeen(entry.isIntersecting));
    io.observe(node);
    return () => io.disconnect();
  }, []);

  return (
    <footer ref={el} className="site-footer" data-live={seen || undefined}>
      <div className="site-footer__sky" aria-hidden="true">
        <span className="site-footer__base" />
        {Array.from({ length: CRESTS }, (_, i) => (
          <span key={i} className="site-footer__crest" />
        ))}
      </div>

      {!phone && (
        <div className="site-footer__water" aria-hidden="true">
          {/* A new surface per theme: the engine keeps its first options. */}
          <AsciiOcean
            key={theme}
            className="site-footer__ripples"
            sharks={[]}
            options={{ theme, transparent: true, cellWidth: 8, fishCount: 0, canSplash: () => false }}
          />
        </div>
      )}

      <div className="site-footer__bar">
        <p className="site-footer__copy">© {new Date().getFullYear()} Oscar Cheung</p>
        <ul className="site-footer__links">
          {LINKS.map((l) => (
            <li key={l.label}>
              <a href={l.href} {...(l.href.startsWith('mailto:') ? {} : { target: '_blank', rel: 'noreferrer' })}>
                {l.label}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </footer>
  );
}

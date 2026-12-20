import { useRef } from 'react';
import { AsciiOcean } from '../vendor/ascii-sharks/react';
import type { SharkSpec } from '../vendor/ascii-sharks';
import { PROFILE } from '../home/config';
import { usePrefs } from '../lib/prefs';
import { PHONE, useMediaQuery } from '../lib/useMediaQuery';
import { play } from '../home/sound';
import './footer.css';

/* The footer: the page fades briefly into a band of soft, even, pale-blue
   water with the homepage's ASCII koi pond in it (its light palette by day,
   its night palette with the lights off). A click in the water
   ripples it, with the pond's drop sound when sound is on. Along the bottom,
   the copyright and the ways to reach me. The pond pauses whenever it's
   scrolled out of view. On a phone there is no water: see below. */

const KOI: SharkSpec[] = [
  { kind: 'kohaku', size: 0.6 },
  { kind: 'sanke', size: 0.56 },
  { kind: 'showa', size: 0.58 },
  { kind: 'ogon', size: 0.53 },
  { kind: 'asagi', size: 0.56 },
  { kind: 'tancho', size: 0.51 },
  { kind: 'kigoi', size: 0.49 },
  { kind: 'kohaku', size: 0.46 },
];

// Presses on the links aren't clicks in the water.
const INTERACTIVE = 'a, button';

const LINKS = [
  { label: 'Email', href: `mailto:${PROFILE.email}` },
  { label: 'LinkedIn', href: PROFILE.linkedin },
  { label: 'Instagram', href: PROFILE.instagram },
  { label: 'X', href: PROFILE.x },
];

export function Footer() {
  const { sound, lights } = usePrefs();
  const theme = lights ? 'light' : 'dark';
  const phone = useMediaQuery(PHONE);
  // The engine keeps its first options for life, so read sound through a ref.
  const soundOn = useRef(sound);
  soundOn.current = sound;

  return (
    <footer className="site-footer" data-plain={phone || undefined}>
      {/* Phones get a plain footer: no water and no fish, just the copyright
          and the links. */}
      {!phone && (
        <div className="site-footer__water" aria-hidden="true">
          {/* A new pond per theme: the engine keeps its first options. */}
          <AsciiOcean
            key={theme}
            className="site-footer__pond"
            sharks={KOI}
            options={{
              theme,
              transparent: true,
              cellWidth: 8,
              fishCount: 26,
              canSplash: (e) => !(e.target as Element | null)?.closest?.(INTERACTIVE),
              onSplash: () => {
                if (soundOn.current) play('drop');
              },
            }}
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

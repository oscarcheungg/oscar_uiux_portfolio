import { ComponentType, Suspense, lazy, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { usePrefs } from '../lib/prefs';
import { PHONE, useMediaQuery } from '../lib/useMediaQuery';
import type { GlassLayerProps, GlassOptics } from '../vendor/liquid-glass/glass-layer';
import './glass.css';

/* The site's liquid glass, drawn by Liquid Glass UI (Bilal Gürşen, MIT;
   vendored as it came in src/vendor/liquid-glass). It pictures what lies
   behind an element, bends that picture at the rim and frosts it, in WebGL.

   Put <Glass /> inside any element that is styled as glass in CSS. It adds
   a layer behind the element's content and draws the glass there. The
   element keeps its CSS look until the first frame is drawn, and for good
   where there is no WebGL2, so nothing is ever blank; once the glass draws,
   glass.css clears the CSS fill and leaves the drop shadow the element
   names in --glass-drop. The engine is a large file, so it loads after the
   page, on its own.

   The tint and the hairline are the element's own --glass and --glass-edge
   (or --glass-white), so each page and each case study's accent keeps its
   colour, in both themes. The glass is kept thin: a narrow rim, little
   light, and no shadow of the engine's own, which grows with the glass and
   is too heavy under a panel. Phones keep the CSS look: there is nothing
   moving behind the glass there, and a phone has better uses for its
   battery. */

/* If the engine can't be fetched (a dropped connection), the glass is simply
   never drawn and the CSS look stays. */
const GlassLayer = lazy<ComponentType<GlassLayerProps>>(() =>
  import('../vendor/liquid-glass/glass-layer').then(
    (engine) => ({ default: engine.GlassLayer }),
    () => ({ default: () => null }),
  ),
);

type Paint = { color: string; alpha: number };

/* A custom property holding rgb() or rgba(), as a colour and how much of
   it there is. */
function paint(el: Element, name: string): Paint | null {
  const n = getComputedStyle(el).getPropertyValue(name).match(/[\d.]+/g);
  if (!n || n.length < 3) return null;
  return { color: `rgb(${n[0]} ${n[1]} ${n[2]})`, alpha: n[3] === undefined ? 1 : Number(n[3]) };
}

export function Glass({
  white = false,
  frost = 8,
  live = false,
  press,
}: {
  /** The white glass (--glass-white) rather than the tinted one. */
  white?: boolean;
  /** How far what's behind is blurred, in px. */
  frost?: number;
  /** Picture the page again on every frame, for glass with something moving
      behind it. Each one costs about a sixth more work per frame on the
      homepage, so only where it shows and only while the glass does. */
  live?: boolean;
  /** A button's glass swells a little under the pointer: the selector of
      the button it belongs to. Left out, the glass holds still. */
  press?: string;
}) {
  const { lights } = usePrefs();
  const phone = useMediaQuery(PHONE);
  const layer = useRef<HTMLSpanElement>(null);
  const [look, setLook] = useState<{ tint: Paint; edge: Paint | null } | null>(null);

  // Read the colours once the theme has settled: the lights switch sets its
  // attribute on <html> after this component hears of the change.
  useLayoutEffect(() => {
    const read = () => {
      const el = layer.current;
      const tint = el && paint(el, white ? '--glass-white' : '--glass');
      if (el && tint) setLook({ tint, edge: paint(el, '--glass-edge') });
    };
    read();
    const frame = requestAnimationFrame(read);
    return () => cancelAnimationFrame(frame);
  }, [lights, white, phone]);

  // The element's own content is not part of what its glass bends.
  useLayoutEffect(() => {
    const owner = layer.current?.parentElement;
    if (!owner || owner.hasAttribute('data-glass-skip')) return;
    owner.setAttribute('data-glass-skip', '');
    return () => owner.removeAttribute('data-glass-skip');
  }, [phone]);

  const optics = useMemo<GlassOptics | undefined>(
    () =>
      look
        ? {
            tintColor: look.tint.color,
            saturation: 1.6,
            // A hairline just inside the rim, where the CSS glass had its edge.
            borderColor: look.edge?.color,
            borderAlpha: look.edge?.alpha ?? 0,
            borderWidth: 1,
            // Thin and flat: a narrow rim, next to no light or shading on
            // the face, and no shadow of the engine's own.
            bevel: 0.6,
            inner: 0,
            light: 0.1,
            shadow: 0,
          }
        : undefined,
    [look],
  );

  if (phone) return null;
  return (
    <span ref={layer} className="glass" data-glass-host="" aria-hidden="true">
      {look && (
        <Suspense fallback={null}>
          <GlassLayer
            surface="liquid"
            tint={look.tint.alpha}
            blur={frost}
            live={live}
            swell={!!press}
            trigger={press}
            pull={false}
            optics={optics}
          />
        </Suspense>
      )}
    </span>
  );
}

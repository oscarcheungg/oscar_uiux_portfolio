import { RefObject, useEffect, useRef, useState, VideoHTMLAttributes } from 'react';

/* Video that only costs anything when it's on screen.

   Case studies are full of long screen recordings, and a page that starts
   downloading every one of them at once leaves its own images (and, after
   you leave, the next page's) waiting behind them. So:

   - useNearView: true once an element comes within a screen or so of the
     viewport, and whether it's in view right now.
   - LazyVideo: a <video> with no source until it nears the viewport; it
     plays while in view and pauses once scrolled away. `playAt` is how much
     of it has to be on screen first (0 to 1), and `restart` plays it from
     the top each time it comes into view, so a walkthrough is never joined
     halfway. `solo` videos take turns: of the ones on screen, only the one
     nearest the middle of the window plays.
   - installVideoCleanup: when any video leaves the page (a route change, a
     closed section), its download is cancelled at once, so the next page
     gets the whole connection. Browsers otherwise keep fetching a removed
     video until it's garbage-collected. */

const MARGIN = '600px 0px';

export function useNearView<T extends Element>(ref: RefObject<T>, playAt = 0) {
  const [near, setNear] = useState(false);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === 'undefined') {
      setNear(true);
      setVisible(true);
      return;
    }
    // Two observers: one generous (start loading), one exact (play/pause).
    const nearIO = new IntersectionObserver((seen) => {
      if (seen.some((e) => e.isIntersecting)) {
        setNear(true);
        nearIO.disconnect();
      }
    }, { rootMargin: MARGIN });
    const viewIO = new IntersectionObserver(
      // On a busy page several changes come at once; the last is how it is now.
      (seen) => {
        const e = seen[seen.length - 1];
        setVisible(e.isIntersecting && e.intersectionRatio >= playAt);
      },
      { threshold: playAt > 0 ? [0, playAt] : 0 },
    );
    nearIO.observe(el);
    viewIO.observe(el);
    return () => {
      nearIO.disconnect();
      viewIO.disconnect();
    };
  }, [ref, playAt]);

  return { near, visible };
}

/* Solo videos: which are on screen enough to play, and which one has the
   floor. The choice is made again whenever that set changes or the page
   scrolls, and a video that gets the floor starts from the top. */
const soloReady = new Map<HTMLVideoElement, boolean>();
let soloNow: HTMLVideoElement | null = null;
let soloFrame = 0;

function pickSolo() {
  soloFrame = 0;
  const mid = window.innerHeight / 2;
  const offCentre = (v: HTMLVideoElement) => {
    const r = v.getBoundingClientRect();
    return Math.abs((r.top + r.bottom) / 2 - mid);
  };
  let best: HTMLVideoElement | null = null;
  let bestD = Infinity;
  soloReady.forEach((ready, v) => {
    if (!ready) return;
    const d = offCentre(v);
    if (d < bestD) {
      bestD = d;
      best = v;
    }
  });
  const next = best as HTMLVideoElement | null;
  // The one playing keeps the floor until another is clearly nearer.
  if (soloNow && next && next !== soloNow && soloReady.get(soloNow) && offCentre(soloNow) - bestD < 48) return;
  if (next === soloNow) return;
  soloNow?.pause();
  soloNow = next;
  if (next) {
    if (next.currentTime > 0) next.currentTime = 0;
    next.play().catch(() => {});
  }
}

function scheduleSolo() {
  if (!soloFrame) soloFrame = requestAnimationFrame(pickSolo);
}

function setSolo(v: HTMLVideoElement, ready: boolean | null) {
  if (ready === null) {
    soloReady.delete(v);
    if (soloNow === v) soloNow = null;
    if (soloReady.size === 0) window.removeEventListener('scroll', scheduleSolo);
  } else {
    if (soloReady.size === 0) window.addEventListener('scroll', scheduleSolo, { passive: true });
    soloReady.set(v, ready);
  }
  scheduleSolo();
}

type LazyVideoProps = Omit<VideoHTMLAttributes<HTMLVideoElement>, 'src' | 'preload'> & {
  src: string;
  playAt?: number;
  restart?: boolean;
  solo?: boolean;
};

export function LazyVideo({ src, autoPlay, playAt = 0, restart = false, solo = false, ...rest }: LazyVideoProps) {
  const ref = useRef<HTMLVideoElement>(null);
  const { near, visible } = useNearView(ref, playAt);

  useEffect(() => {
    const v = ref.current;
    if (!v || !near || !autoPlay) return;
    if (solo) {
      setSolo(v, visible);
      return;
    }
    if (visible) {
      if (restart && v.currentTime > 0) v.currentTime = 0;
      v.play().catch(() => {});
    } else v.pause();
  }, [near, visible, autoPlay, restart, solo]);

  // A solo video that leaves the page gives up its turn.
  useEffect(() => {
    const v = ref.current;
    return () => {
      if (v && solo) setSolo(v, null);
    };
  }, [solo]);

  return <video ref={ref} src={near ? src : undefined} preload={near ? 'auto' : 'none'} {...rest} />;
}

/* Stop a video's download for good. */
export function unloadVideo(v: HTMLVideoElement) {
  v.pause();
  v.removeAttribute('src');
  v.querySelectorAll('source').forEach((s) => s.removeAttribute('src'));
  v.load();
}

export function installVideoCleanup() {
  const mo = new MutationObserver((records) => {
    for (const r of records) {
      r.removedNodes.forEach((node) => {
        if (!(node instanceof Element)) return;
        const videos = node instanceof HTMLVideoElement ? [node] : Array.from(node.querySelectorAll('video'));
        // A node React merely moved is back in the page by now; leave it be.
        videos.forEach((v) => !v.isConnected && unloadVideo(v));
      });
    }
  });
  mo.observe(document.body, { childList: true, subtree: true });
  return () => mo.disconnect();
}

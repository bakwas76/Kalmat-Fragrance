import { useLayoutEffect, useRef, useState } from 'react';
import { isCovered, markRevealed } from '@/lib/splash';
import { BG, INK, P, STAGE, createArt, io } from './loaderArt';
import soundUrl from '@/assets/loader/kalmat.m4a';

const MAX_MS = 20000; // never trap a visitor behind a stuck request
const SETTLED_MS = 900; // page must stop adding images for this long
const INTRO = 5.55; // seconds: the animation is complete, the circle may rise
const RISE = 0.7; // the round curve grows from the bottom
const LIFT = 0.75;

/**
 * Opening loader. Stays until fonts, data and the page's images have arrived,
 * then a curve rises over it and lifts away to uncover the finished page.
 */
export default function Splash() {
  const [show, setShow] = useState(isCovered);
  const ref = useRef<HTMLCanvasElement>(null);

  useLayoutEffect(() => {
    const canvas = ref.current;
    const x = canvas?.getContext('2d');
    if (!show || !canvas || !x) {
      document.documentElement.classList.remove('kx-booting');
      return;
    }

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const start = performance.now();
    let ready = false;
    let lastKey = '';
    let since = start;

    // real readiness: watch the images the app renders
    const watch = window.setInterval(() => {
      const app = document.getElementById('root')!;
      const imgs = Array.from(app.querySelectorAll('img'));
      imgs.forEach((i) => { if (i.loading === 'lazy') i.loading = 'eager'; });
      const done = imgs.filter((i) => i.complete).length;
      const busy = app.querySelector('[aria-busy="true"], [data-loading]') !== null;
      const key = `${done}/${imgs.length}/${busy}`;
      if (key !== lastKey) { lastKey = key; since = performance.now(); }
      const settled = !busy && done === imgs.length && performance.now() - since > SETTLED_MS;
      ready = (settled && document.readyState === 'complete') || performance.now() - start > MAX_MS;
    }, 150);

    let raf = 0;
    let last = 0;
    let t = 0; // animation clock; it never jumps ahead when the page is busy loading
    let exit = -1; // seconds since the exit began
    let gone = 0;

    let frozenWait = 0; // wave position when the curve started, so letters never snap
    const paint = createArt();
    // the animation's own sound; browsers that block autoplay simply stay silent
    const sound = reduce ? null : new Audio(soundUrl);
    const draw = () => {
      const d = window.devicePixelRatio || 1, w = window.innerWidth, h = window.innerHeight;
      if (canvas.width !== Math.round(w * d) || canvas.height !== Math.round(h * d)) {
        canvas.width = Math.round(w * d);
        canvas.height = Math.round(h * d);
      }
      x.setTransform(d, 0, 0, d, 0, 0);
      x.clearRect(0, 0, w, h);
      const s = Math.min(w / 1080, h / 1700);

      if (exit >= RISE) {
        // the sheet lifts off the page with a curved trailing edge
        const k = io(P(exit, RISE, RISE + LIFT));
        const bulge = Math.min(h * 0.22, 180);
        const edge = h - (h + bulge) * k;
        x.beginPath();
        x.moveTo(0, -1);
        x.lineTo(w, -1);
        x.lineTo(w, edge);
        x.quadraticCurveTo(w / 2, edge + bulge * 2 * Math.sin(Math.PI * k), 0, edge);
        x.fillStyle = INK;
        x.fill();
        return;
      }

      x.fillStyle = BG;
      x.fillRect(0, 0, w, h);
      const ox = (w - STAGE.W * s) / 2;
      x.save();
      x.translate(ox, (h - STAGE.H * s) / 2);
      x.scale(s, s);
      const wait = exit >= 0 ? frozenWait + (frozenWait > 0 ? exit : 0) : Math.max(0, t - INTRO);
      paint(x, reduce ? INTRO : t + Math.max(0, exit), reduce ? 0 : wait);
      x.restore();

      // the outro: a round curve rises from the bottom
      const a = exit < 0 ? 0 : io(P(exit, 0, RISE));
      if (a > 0) {
        const cy = h + 100 * s;
        x.beginPath();
        x.arc(w / 2, cy, (Math.hypot(w / 2, cy) + 10) * a, 0, Math.PI * 2);
        x.fillStyle = INK;
        x.fill();
      }
    };

    const frame = (now: number) => {
      const dt = last ? Math.min((now - last) / 1000, 1 / 30) : 0;
      last = now;

      if (reduce) {
        draw();
        if (!ready) { raf = requestAnimationFrame(frame); return; }
        clearInterval(watch);
        markRevealed();
        canvas.style.opacity = '0';
        gone = window.setTimeout(() => setShow(false), 350);
        return;
      }

      if (exit < 0) {
        t += dt;
        if (ready && t >= INTRO) {
          exit = 0;
          frozenWait = t - INTRO;
          clearInterval(watch);
        }
      } else {
        const before = exit;
        exit += dt;
        if (before < RISE && exit >= RISE) markRevealed();
      }

      draw();

      if (exit >= RISE + LIFT) { setShow(false); return; }
      raf = requestAnimationFrame(frame);
    };

    // deferred one tick so React's development double-mount never starts the sound twice
    const boot = window.setTimeout(() => {
      sound?.play().catch(() => {});
      draw();
      document.documentElement.classList.remove('kx-booting');
      raf = requestAnimationFrame(frame);
    });

    return () => {
      clearTimeout(boot);
      cancelAnimationFrame(raf);
      clearInterval(watch);
      clearTimeout(gone);
      sound?.pause();
    };
  }, [show]);

  if (!show) return null;

  return (
    <div role="status" aria-label="Loading Kalmat Fragrance" data-lenis-prevent className="kx-splash fixed inset-0 z-[200]">
      <canvas ref={ref} aria-hidden="true" className="h-full w-full transition-opacity duration-300" />
    </div>
  );
}

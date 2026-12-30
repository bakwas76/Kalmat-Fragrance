// The brand's own loading animation (supplied as a standalone canvas file), recoloured to the site palette.
// Designed on a 1080 x 1920 stage: a drop falls, splits into six, becomes "Kalmat", pours into
// "Fragrance", and "Kalmat" returns above it.
import glyphs from '@/assets/loader/glyphs.json';

export const BG = '#F5F5B8'; // brand primary
export const INK = '#A10B2B'; // brand secondary
const W = 1080;
const H = 1920;

type Pt = number[];
type Ctx = CanvasRenderingContext2D;
type Morph = [Pt[], Pt[]][];

export const cl = (v: number) => Math.max(0, Math.min(1, v));
export const P = (t: number, a: number, b: number) => cl((t - a) / (b - a));
export const io = (v: number) => (v < 0.5 ? 4 * v * v * v : 1 - Math.pow(-2 * v + 2, 3) / 2);
const out = (v: number) => 1 - Math.pow(1 - v, 4);
// slight anticipation and overshoot
const bk = (v: number) => {
  const k = 1.6;
  return v < 0.5 ? (4 * v * v * ((k + 1) * 2 * v - k)) / 2 : (Math.pow(2 * v - 2, 2) * ((k + 1) * (2 * v - 2) + k) + 2) / 2;
};
const spring = (v: number) => (v <= 0 ? 0 : v >= 1 ? 1 : 1 - Math.exp(-6.5 * v) * Math.cos(11 * v));

const area = (p: Pt[]) => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0) / 2;
const cen = (p: Pt[]) => p.reduce((s, a) => [s[0] + a[0] / p.length, s[1] + a[1] / p.length], [0, 0]);

function align(a: Pt[], b: Pt[]) {
  const ca = cen(a), cb = cen(b), n = a.length;
  let best = 0, bd = 1e18;
  for (let o = 0; o < n; o += 2) {
    let d = 0;
    for (let i = 0; i < n; i += 4) {
      const q = b[(i + o) % n];
      d += (a[i][0] - ca[0] - q[0] + cb[0]) ** 2 + (a[i][1] - ca[1] - q[1] + cb[1]) ** 2;
    }
    if (d < bd) { bd = d; best = o; }
  }
  return a.map((_, i) => b[(i + best) % n]);
}

const big = glyphs.big as Pt[][][];
const mid = glyphs.mid as Pt[][][];
const MAIN = Math.sign(area(big[2].reduce((a, b) => (Math.abs(area(a)) > Math.abs(area(b)) ? a : b))));

// pair outlines: outer with outer, hole with hole; a missing one grows from a point
function pair(A: Pt[][], B: Pt[][]): Morph {
  const res: Morph = [];
  for (const sg of [1, -1]) {
    const f = (g: Pt[][]) => g.filter((p) => Math.sign(area(p)) === sg * MAIN).sort((a, b) => Math.abs(area(b)) - Math.abs(area(a)));
    const a = f(A), b = f(B);
    for (let i = 0; i < Math.max(a.length, b.length); i++) {
      let p = a[i], q = b[i];
      if (!p) { const m = cen(a[0] ? a[a.length - 1] : q); p = q.map(() => m); }
      if (!q) { const m = cen(b[0] ? b[b.length - 1] : p); q = p.map(() => m); }
      res.push([p, align(p, q)]);
    }
  }
  return res;
}

const ring = (cx: number, cy: number, rx: number, ry: number): Pt[][] => [
  Array.from({ length: 180 }, (_, i) => {
    const a = ((MAIN * i) / 180) * Math.PI * 2;
    return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)];
  }),
];

/** Builds the artwork once; returns a painter for time `t` (seconds). */
export function createArt() {
  const M1 = big.map((g, i) => pair(ring(240 + i * 120, 960, 62, 13), g));
  const map = [0, 1, 1, 2, 3, 3, 4, 5, 5];
  const M2 = mid.map((g, j) => pair(big[map[j]], g));

  function path(x: Ctx, m: Morph, q: number, dy: number) {
    const e = bk(q), soft = Math.sin(Math.PI * cl(q));
    x.beginPath();
    for (const [a, b] of m) {
      for (let i = 0; i < a.length; i++) {
        const w = soft * 7 * Math.sin((i / 180) * Math.PI * 6 + q * 7);
        const px = a[i][0] + (b[i][0] - a[i][0]) * e + w;
        const py = a[i][1] + (b[i][1] - a[i][1]) * e + w + dy;
        if (i) x.lineTo(px, py); else x.moveTo(px, py);
      }
      x.closePath();
    }
    return soft;
  }

  // liquid body plus two fading echoes trailing behind it
  function shape(x: Ctx, m: Morph, q: number, dy = 0) {
    const base = x.globalAlpha;
    x.fillStyle = INK;
    if (q > 0 && q < 1) {
      for (const [lag, al] of [[0.2, 0.16], [0.1, 0.3]]) {
        path(x, m, cl(q - lag), dy);
        x.globalAlpha = base * al;
        x.fill();
        x.globalAlpha = base;
      }
    }
    const soft = path(x, m, q, dy);
    x.fill('nonzero');
    if (soft > 0.02) {
      x.strokeStyle = INK;
      x.lineWidth = 9 * soft;
      x.lineJoin = x.lineCap = 'round';
      x.stroke();
    }
  }

  function disc(x: Ctx, cx: number, cy: number, rx: number, ry: number) {
    x.beginPath();
    x.ellipse(cx, cy, rx, ry, 0, 0, 7);
    x.fillStyle = INK;
    x.fill();
  }

  /**
   * Paints time `t` in stage units. `wait` is time spent holding for the page to load.
   */
  return function paint(x: Ctx, t: number, wait: number) {
    const z = 1 + 0.045 * P(t, 0, 8.5);
    x.save();
    x.translate(540, 960);
    x.scale(z, z);
    x.translate(-540, -960);
    if (t < 1.05) {
      // a drop falls, splats and stretches into six
      if (t < 0.45) {
        const q = P(t, 0, 0.45);
        disc(x, 540, -60 + 1020 * q * q, 34 - 6 * q, 34 + 50 * q);
      } else {
        const s = spring(P(t, 0.45, 1.15)), d = io(P(t, 0.7, 1.05));
        if (d <= 0) disc(x, 540, 960, Math.max(1, 34 + 330 * s), Math.max(13, 70 - 57 * s));
        else for (let i = 0; i < 6; i++) disc(x, 540 + (240 + i * 120 - 540) * (0.75 + 0.25 * d), 960, 62 + (1 - d) * 18, 13);
        for (let i = 0; i < 8; i++) {
          const q = P(t, 0.45, 0.85);
          if (q < 1) {
            const a = Math.PI + (i * Math.PI) / 7;
            disc(x, 540 + Math.cos(a) * (60 + 260 * out(q)), 960 + Math.sin(a) * (40 + 180 * out(q)) + 200 * q * q, 13 * (1 - q), 13 * (1 - q));
          }
        }
      }
    } else if (t < 3.0) {
      M1.forEach((m, i) => shape(x, m, P(t, 1.05 + i * 0.09, 1.85 + i * 0.09), -22 * Math.sin(Math.PI * P(t, 2.35 + i * 0.06, 2.75 + i * 0.06))));
    } else {
      // "Fragrance" settles lower and "Kalmat" fades in above it
      const m = io(P(t, 4.05, 4.75));
      const amp = out(P(wait, 0, 0.6)); // while images still load, a slow wave passes through the letters
      const bob = (i: number) => -18 * amp * Math.pow(Math.max(0, Math.sin(wait * 3.2 - i * 0.55)), 3);
      x.save();
      x.translate(540, 1010 + 150 * m);
      x.scale(1 - 0.18 * m, 1 - 0.18 * m);
      x.translate(-540, -1010);
      M2.forEach((p, j) => shape(x, p, P(t, 3.0 + j * 0.05, 3.85 + j * 0.05), bob(j + 6)));
      x.restore();
      M1.forEach((p, i) => {
        const q = out(P(t, 4.3 + i * 0.07, 5.0 + i * 0.07));
        if (q > 0) {
          x.globalAlpha = q;
          shape(x, p, 1, -25 + 40 * (1 - q) + bob(i));
          x.globalAlpha = 1;
        }
      });
    }
    x.restore();
    x.globalAlpha = 1;
  };
}

export const STAGE = { W, H };

// Paints the intro cloud sprites (public/media/clouds/cloud-N.webp) as digital gouache:
// chunky flat-brush strokes laid in planes of light and shadow, like a concept-art sky study.
//
// How it works
// 1. A cumulus is modelled as a heap of spheres. Their union gives a height field, and its normals
//    are lit from the upper left. The light is cut into a few flat tones (warm white, cream, lilac,
//    dusty blue), so the forms read as painted planes rather than smooth gradients.
// 2. The picture is then built only from brush strokes: big flat strokes first, following the form,
//    then smaller strokes along the edges between tones, then a few bright dabs on the lit tops.
//    Every stroke has bristle streaks and a dry, broken end, and its colour is sampled from the tone
//    under it with a little hue drift, so nothing is a clean fill.
// Run: node scripts/paint-clouds.mjs      (pure JS raster; sharp only encodes the result)
import sharp from "sharp";
import { mkdirSync } from "node:fs";

const W = 1100, H = 700;
mkdirSync("public/media/clouds", { recursive: true });

function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
// smooth value noise
function noise2(seed) {
  const r = rng(seed), P = new Float32Array(512 * 512); for (let i = 0; i < P.length; i++) P[i] = r();
  const g = (x, y) => P[((y & 511) << 9) | (x & 511)];
  return (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const a = g(xi, yi), b = g(xi + 1, yi), c = g(xi, yi + 1), d = g(xi + 1, yi + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
}
const hex = (h) => [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255];
// tones, dark to light: dusty blue shadow, lilac, cool grey-lilac, cream, warm white
const TONES = ["#7f8db3", "#a3a9c9", "#c8c6db", "#ece5dc", "#fff9ef"].map(hex);

function paint(seed) {
  const r = rng(seed), n1 = noise2(seed + 1), n2 = noise2(seed + 2);
  // ---- 1. the form: a wide flat base, a few big heaped masses on it, small cauliflower bumps on top.
  // Each piece is an ellipsoid; their heights are merged with a smooth max, so the masses flow into
  // each other in broad planes instead of reading as separate balls.
  const E = [];
  const cx = W * (0.44 + r() * 0.12), base = H * 0.8;
  E.push({ x: cx, y: base - 40, rx: W * (0.34 + r() * 0.06), ry: 62, rz: 70 });           // base slab
  const big = 3 + Math.floor(r() * 2);
  for (let i = 0; i < big; i++) {
    const u = big === 1 ? 0 : i / (big - 1) - 0.5;
    const rad = 120 + r() * 60 - Math.abs(u) * 50;
    E.push({ x: cx + u * W * 0.4 + (r() - 0.5) * 40, y: base - 70 - rad * 0.75 + Math.abs(u) * 90, rx: rad * 1.1, ry: rad, rz: rad });
  }
  // one taller tower, off centre
  const tr = 95 + r() * 30;
  E.push({ x: cx + (r() - 0.5) * 120, y: base - 260 - r() * 60, rx: tr, ry: tr * 1.05, rz: tr });
  // cauliflower bumps on the upper edge of the big masses
  const tops = E.slice(1);
  for (let i = 0; i < 14; i++) {
    const m = tops[Math.floor(r() * tops.length)];
    const th = -Math.PI * (0.15 + 0.7 * r());
    const rad = 30 + r() * 34;
    E.push({ x: m.x + Math.cos(th) * m.rx * 0.82, y: m.y + Math.sin(th) * m.ry * 0.82, rx: rad, ry: rad, rz: rad * 1.1 });
  }

  const hf = new Float32Array(W * H);
  const K = 0.06; // smooth-max sharpness
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let acc = 0, any = false;
    for (const e of E) {
      const dx = (x - e.x) / e.rx, dy = (y - e.y) / e.ry, q = 1 - dx * dx - dy * dy;
      if (q > 0) { const z = e.rz * Math.sqrt(q); acc += Math.exp(K * z); any = true; }
    }
    let h = any ? Math.log(acc) / K : 0;
    if (y > base) h *= Math.max(0, 1 - (y - base) / 14);       // flat underside
    hf[y * W + x] = h > 0 ? h : 0;
  }
  const L = [-0.55, -0.62, 0.56]; { const m = Math.hypot(...L); L[0] /= m; L[1] /= m; L[2] /= m; }
  const tone = new Float32Array(W * H).fill(-1);
  const ang = new Float32Array(W * H);
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
    const i = y * W + x, h = hf[i]; if (h <= 0) continue;
    const gx = (hf[i + 1] - hf[i - 1]) * 0.5, gy = (hf[i + W] - hf[i - W]) * 0.5;
    let nx = -gx, ny = -gy, nz = 1.6; const m = Math.hypot(nx, ny, nz); nx /= m; ny /= m; nz /= m;
    let lit = nx * L[0] + ny * L[1] + nz * L[2];
    lit = (lit - 0.5) * 1.25 + 0.6;                               // push light and shade apart
    lit -= Math.max(0, (y - (base - 70)) / 140) * 0.55;          // the belly of the cloud sits in shade
    lit += (n1(x / 60, y / 60) - 0.5) * 0.25;                     // break up the tone boundaries
    tone[i] = Math.max(0, Math.min(1, lit));
    ang[i] = Math.atan2(gy, gx) + Math.PI / 2;                     // along the form (across the gradient)
  }
  const toneAt = (x, y) => { x |= 0; y |= 0; if (x < 0 || y < 0 || x >= W || y >= H) return -1; return tone[y * W + x]; };
  const colourOf = (t) => {
    const f = t * (TONES.length - 1), i = Math.min(TONES.length - 2, Math.floor(f)), k = f - i;
    const step = k < 0.5 ? 0 : 1;                                   // posterise: flat planes
    return TONES[i + step];
  };

  // ---- 2. the canvas and the brush
  const img = new Float32Array(W * H * 4);
  function stroke(x0, y0, len, wid, a, col, alpha, s) {
    const ca = Math.cos(a), sa = Math.sin(a);
    const ext = Math.ceil(Math.hypot(len, wid) / 2) + 2;
    const bristle = noise2(s), ends = noise2(s + 9);
    const jitter = [(r() - 0.5) * 0.05, (r() - 0.5) * 0.05, (r() - 0.5) * 0.06];
    for (let y = Math.max(0, (y0 - ext) | 0); y < Math.min(H, y0 + ext); y++) for (let x = Math.max(0, (x0 - ext) | 0); x < Math.min(W, x0 + ext); x++) {
      const dx = x - x0, dy = y - y0;
      const u = (dx * ca + dy * sa) / (len / 2), v = (-dx * sa + dy * ca) / (wid / 2);
      if (Math.abs(v) > 1) continue;
      const endLimit = 0.82 + ends(v * 3, 0.5) * 0.2;              // ragged, dry ends
      if (Math.abs(u) > endLimit) continue;
      let a1 = alpha;
      a1 *= 0.72 + 0.28 * bristle(u * 1.2, v * 7);                 // bristle streaks along the stroke
      a1 *= Math.min(1, (endLimit - Math.abs(u)) * 6);             // ends thin out
      a1 *= Math.min(1, (1 - Math.abs(v)) * 5);
      if (u > 0.2) a1 *= 1 - (u - 0.2) * 0.9 * bristle(u * 4, v * 9); // paint runs out toward the tail
      if (a1 <= 0) continue;
      const o = (y * W + x) * 4;
      for (let c = 0; c < 3; c++) img[o + c] = img[o + c] * (1 - a1) + Math.min(1, Math.max(0, col[c] + jitter[c])) * a1;
      img[o + 3] = img[o + 3] + a1 * (1 - img[o + 3]);
    }
  }

  // pass A: big flat strokes over the whole form, roughly following it, with a diagonal bias
  let sid = seed * 100;
  for (let y = 0; y < H; y += 18) for (let x = 0; x < W; x += 18) {
    const jx = x + (r() - 0.5) * 16, jy = y + (r() - 0.5) * 16;
    const t = toneAt(jx, jy); if (t < 0) continue;
    const a = -0.22 + Math.sin(ang[(jy | 0) * W + (jx | 0)]) * 0.35 + (r() - 0.5) * 0.35;
    stroke(jx, jy, 70 + r() * 60, 24 + r() * 18, a, colourOf(t), 0.93, sid++);
  }
  // pass B: medium strokes where the tone changes, so the planes get crisp painted edges
  for (let y = 0; y < H; y += 9) for (let x = 0; x < W; x += 9) {
    const jx = x + (r() - 0.5) * 8, jy = y + (r() - 0.5) * 8;
    const t = toneAt(jx, jy); if (t < 0) continue;
    const t2 = toneAt(jx + 10, jy + 10), t3 = toneAt(jx - 10, jy - 10);
    const edge = t2 < 0 || t3 < 0 || Math.abs(colourOf(t)[0] - colourOf(t2 < 0 ? t : t2)[0]) > 0.02 || Math.abs(colourOf(t)[0] - colourOf(t3 < 0 ? t : t3)[0]) > 0.02;
    if (!edge || r() > 0.7) continue;
    const a = -0.22 + Math.sin(ang[(jy | 0) * W + (jx | 0)]) * 0.5 + (r() - 0.5) * 0.3;
    stroke(jx, jy, 30 + r() * 26, 11 + r() * 8, a, colourOf(t), 0.96, sid++);
  }
  // pass C: bright dabs on the lit tops, and a few cool strokes in the deep shade
  for (let k = 0; k < 260; k++) {
    const x = r() * W, y = r() * H, t = toneAt(x, y); if (t < 0) continue;
    if (t > 0.78) stroke(x, y, 16 + r() * 20, 7 + r() * 6, -0.3 + (r() - 0.5) * 0.8, TONES[4], 0.95, sid++);
    else if (t < 0.25 && r() < 0.5) stroke(x, y, 30 + r() * 30, 10 + r() * 8, -0.2 + (r() - 0.5) * 0.5, TONES[0], 0.6, sid++);
  }
  // dry edge: scumble the silhouette with a few strokes that drag out past it
  for (let k = 0; k < 220; k++) {
    const x = r() * W, y = r() * H, t = toneAt(x, y); if (t < 0) continue;
    const out = toneAt(x + 22, y) < 0 || toneAt(x - 22, y) < 0 || toneAt(x, y - 22) < 0;
    if (!out) continue;
    stroke(x, y, 40 + r() * 40, 12 + r() * 10, -0.15 + (r() - 0.5) * 0.3, colourOf(t), 0.45, sid++);
  }

  // canvas tooth: a little grain in the paint
  const buf = Buffer.alloc(W * H * 4);
  for (let i = 0; i < W * H; i++) {
    const g = (n2((i % W) / 1.3, ((i / W) | 0) / 1.3) - 0.5) * 0.06;
    for (let c = 0; c < 3; c++) buf[i * 4 + c] = Math.round(Math.min(1, Math.max(0, img[i * 4 + c] / Math.max(img[i * 4 + 3], 1e-3) + g)) * 255);
    buf[i * 4 + 3] = Math.round(Math.min(1, img[i * 4 + 3]) * 255);
  }
  return buf;
}

for (let i = 0; i < 4; i++) {
  const buf = paint(23 + i * 37);
  const out = `public/media/clouds/cloud-${i}.webp`;
  const info = await sharp(buf, { raw: { width: W, height: H, channels: 4 } }).webp({ quality: 84, alphaQuality: 85 }).toFile(out);
  console.log(out, info.width, info.height, info.size);
}

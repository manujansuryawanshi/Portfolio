"use client";
// Screen-space painterly passes for the island (postprocessing Effects):
//  - Kuwahara: generalized 8-sector Kuwahara (polynomial sector weights, one pass). Flattens the
//    image into paint dabs while keeping edges; the variance weighting picks the calmest sector.
//  - InkPaper: wobbly hand-drawn ink lines from depth creases / silhouettes (plus normal breaks when
//    a normal pass is available), a gentle painterly grade (cool shadows, warm lights) and paper grain.
// References: Kyprianidis et al. "Image and Video Abstraction by Anisotropic Kuwahara Filtering",
// Maxime Heckel "On Crafting Painterly Shaders" and "Moebius-style post-processing".
import { forwardRef, useContext, useEffect, useMemo } from "react";
import { Effect, EffectAttribute } from "postprocessing";
import { EffectComposerContext } from "@react-three/postprocessing";
import * as THREE from "three";

const KUWAHARA = /* glsl */ `
uniform float sharpness;
uniform float spread;

void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
  vec3 m[8]; vec3 s[8]; float w[8];
  for (int k = 0; k < 8; k++) { m[k] = vec3(0.0); s[k] = vec3(0.0); w[k] = 0.0; }
  const float R = float(RADIUS);
  float zeta = 2.0 / R;
  float sinZ = sin(0.58);
  float eta = (zeta + cos(0.58)) / (sinZ * sinZ);
  for (int y = -RADIUS; y <= RADIUS; y++) {
    for (int x = -RADIUS; x <= RADIUS; x++) {
      vec2 v = vec2(float(x), float(y)) / R;
      if (dot(v, v) > 1.0) continue;
      vec3 c = texture2D(inputBuffer, uv + vec2(float(x), float(y)) * texelSize * spread).rgb;
      vec3 cc = c / (1.0 + c);                    // compressed copy for the variance (HDR safe)
      float wt[8];
      float sum = 0.0;
      float vxx = zeta - eta * v.x * v.x;
      float vyy = zeta - eta * v.y * v.y;
      float z;
      z = max(0.0, v.y + vxx);  wt[0] = z * z; sum += wt[0];
      z = max(0.0, -v.x + vyy); wt[2] = z * z; sum += wt[2];
      z = max(0.0, -v.y + vxx); wt[4] = z * z; sum += wt[4];
      z = max(0.0, v.x + vyy);  wt[6] = z * z; sum += wt[6];
      vec2 r = 0.70710678 * vec2(v.x - v.y, v.x + v.y);
      vxx = zeta - eta * r.x * r.x;
      vyy = zeta - eta * r.y * r.y;
      z = max(0.0, r.y + vxx);  wt[1] = z * z; sum += wt[1];
      z = max(0.0, -r.x + vyy); wt[3] = z * z; sum += wt[3];
      z = max(0.0, -r.y + vxx); wt[5] = z * z; sum += wt[5];
      z = max(0.0, r.x + vyy);  wt[7] = z * z; sum += wt[7];
      float g = exp(-3.125 * dot(v, v)) / max(sum, 1e-5);
      for (int k = 0; k < 8; k++) {
        float wk = wt[k] * g;
        m[k] += c * wk;
        s[k] += cc * cc * wk;
        w[k] += wk;
      }
    }
  }
  // second pass over the sectors: mean of the compressed colour for the variance
  vec4 acc = vec4(0.0);
  for (int k = 0; k < 8; k++) {
    if (w[k] <= 0.0) continue;
    vec3 mean = m[k] / w[k];
    vec3 mc = mean / (1.0 + mean);
    vec3 var = abs(s[k] / w[k] - mc * mc);
    float sigma2 = var.r + var.g + var.b;
    float wk = 1.0 / (1.0 + pow(sharpness * 1000.0 * sigma2, 4.0));
    acc += vec4(mean * wk, wk);
  }
  outputColor = vec4(acc.w > 0.0 ? acc.rgb / acc.w : inputColor.rgb, inputColor.a);
}
`;

export class KuwaharaEffect extends Effect {
  constructor({ radius = 3, sharpness = 0.6, spread = 1.0 } = {}) {
    super("KuwaharaEffect", KUWAHARA, {
      attributes: EffectAttribute.CONVOLUTION,
      defines: new Map([["RADIUS", String(Math.max(1, Math.round(radius)))]]),
      uniforms: new Map<string, THREE.Uniform>([
        ["sharpness", new THREE.Uniform(sharpness)],
        ["spread", new THREE.Uniform(spread)],
      ]),
    });
  }
}

const INK = /* glsl */ `
uniform vec3 inkColor;
uniform float inkStrength;
uniform float thickness;
uniform float paper;
uniform float grade;
#ifdef USE_NORMALS
uniform sampler2D tNormal;
#endif

float iHash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float iNoise(vec2 p) {
  vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(iHash(i), iHash(i + vec2(1, 0)), f.x), mix(iHash(i + vec2(0, 1)), iHash(i + vec2(1, 1)), f.x), f.y);
}
float dist(vec2 p) { return -getViewZ(readDepth(p)); }

void mainImage(const in vec4 inputColor, const in vec2 uv, const in float depth, out vec4 outputColor) {
  vec2 px = texelSize * thickness;
  // hand wobble: the line follows a slowly drifting offset, like a pen that is not quite steady
  vec2 q = uv * resolution;
  vec2 wob = (vec2(iNoise(q * 0.035), iNoise(q * 0.035 + 17.0)) - 0.5) * texelSize * 2.2;
  vec2 p = uv + wob;
  float c = dist(p);
  float l = dist(p - vec2(px.x, 0.0)), r = dist(p + vec2(px.x, 0.0));
  float d = dist(p - vec2(0.0, px.y)), u = dist(p + vec2(0.0, px.y));
  float sil = max(max(abs(l - c), abs(r - c)), max(abs(u - c), abs(d - c))) / c;
  float crease = (abs(l + r - 2.0 * c) + abs(u + d - 2.0 * c)) / c;
  float e = smoothstep(0.018, 0.045, sil);
  e = max(e, smoothstep(0.005, 0.016, crease) * 0.85);
#ifdef USE_NORMALS
  vec3 nc = texture2D(tNormal, p).xyz * 2.0 - 1.0;
  float nd = 0.0;
  nd = max(nd, 1.0 - dot(nc, texture2D(tNormal, p - vec2(px.x, 0.0)).xyz * 2.0 - 1.0));
  nd = max(nd, 1.0 - dot(nc, texture2D(tNormal, p + vec2(px.x, 0.0)).xyz * 2.0 - 1.0));
  nd = max(nd, 1.0 - dot(nc, texture2D(tNormal, p - vec2(0.0, px.y)).xyz * 2.0 - 1.0));
  nd = max(nd, 1.0 - dot(nc, texture2D(tNormal, p + vec2(0.0, px.y)).xyz * 2.0 - 1.0));
  e = max(e, smoothstep(0.28, 0.55, nd) * 0.9);
#endif
  // lines thin out into the distance and break up a little (dry brush)
  e *= 1.0 - smoothstep(70.0, 240.0, c);
  e *= 0.75 + 0.25 * iNoise(q * 0.12);

  vec3 col = inputColor.rgb;
  // painterly grade: a touch more saturation, cool shadows, warm lights
  float lum = dot(col, vec3(0.2126, 0.7152, 0.0722));
  col = mix(vec3(lum), col, 1.0 + 0.16 * grade);
  vec3 tint = mix(vec3(0.9, 0.95, 1.1), vec3(1.05, 1.0, 0.93), smoothstep(0.04, 0.55, lum));
  col *= mix(vec3(1.0), tint, grade);
  // ink: a deep, slightly coloured line rather than pure black
  vec3 ink = mix(inkColor, col * 0.3, 0.45);
  col = mix(col, ink, clamp(e, 0.0, 1.0) * inkStrength);
  // paper: fine grain, a coarser tooth and faint long fibres
  float g = iNoise(q * 0.55) * 0.45 + iNoise(q * 0.16 + 3.0) * 0.35 + iNoise(q * vec2(0.03, 0.4) + 9.0) * 0.2;
  col *= 1.0 + (g - 0.5) * paper;
  outputColor = vec4(col, inputColor.a);
}
`;

export class InkPaperEffect extends Effect {
  constructor({ inkColor = "#2b2130", inkStrength = 0.85, thickness = 1.0, paper = 0.09, grade = 1.0, normals = null as THREE.Texture | null } = {}) {
    super("InkPaperEffect", INK, {
      attributes: EffectAttribute.DEPTH,
      defines: normals ? new Map([["USE_NORMALS", "1"]]) : new Map(),
      uniforms: new Map<string, THREE.Uniform>([
        ["inkColor", new THREE.Uniform(new THREE.Color(inkColor))],
        ["inkStrength", new THREE.Uniform(inkStrength)],
        ["thickness", new THREE.Uniform(thickness)],
        ["paper", new THREE.Uniform(paper)],
        ["grade", new THREE.Uniform(grade)],
        ["tNormal", new THREE.Uniform(normals)],
      ]),
    });
  }
}

// Hand-drawn pass for the Painted look: a sketchbook page rather than a render.
//  - pencil/ink outlines drawn twice with two unsteady "pen passes" (depth + normal breaks)
//  - line boil: every wobble re-seeds about 8 times a second, like redrawn animation frames
//  - pencil hatching in the shadows: tapered, broken strokes; cross-hatch and a third layer as it gets darker
//  - watercolour: the wash bleeds a little past edges, pigment pools at colour boundaries, uneven
//    blotches and granulation in the darks
//  - warm paper colour, tooth and fibres over everything
// Screen-space by design (hatching boils with the lines, so it reads as drawn, not textured).
// References: Bousseau et al. "Interactive watercolor rendering with temporal coherence and abstraction",
// Praun et al. "Real-Time Hatching", Lake et al. "Stylized rendering techniques for scalable real-time 3D animation".
const SKETCH = /* glsl */ `
uniform vec3 inkColor;
uniform float inkStrength;
uniform float thickness;
uniform float hatch;
uniform float wash;
uniform float paper;
uniform float grade;
uniform float boil;
#ifdef USE_NORMALS
uniform sampler2D tNormal;
#endif

float sHash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float sNoise(vec2 p) {
  vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(sHash(i), sHash(i + vec2(1, 0)), f.x), mix(sHash(i + vec2(0, 1)), sHash(i + vec2(1, 1)), f.x), f.y);
}
float sFbm(vec2 p) { return sNoise(p) * 0.55 + sNoise(p * 2.3 + 7.1) * 0.3 + sNoise(p * 5.1 + 3.7) * 0.15; }
float sDist(vec2 p) { return -getViewZ(readDepth(p)); }

float edgeAt(vec2 p, vec2 px) {
  float c = sDist(p);
  float l = sDist(p - vec2(px.x, 0.0)), r = sDist(p + vec2(px.x, 0.0));
  float d = sDist(p - vec2(0.0, px.y)), u = sDist(p + vec2(0.0, px.y));
  float sil = max(max(abs(l - c), abs(r - c)), max(abs(u - c), abs(d - c))) / c;
  float crease = (abs(l + r - 2.0 * c) + abs(u + d - 2.0 * c)) / c;
  float e = smoothstep(0.016, 0.04, sil);
  e = max(e, smoothstep(0.005, 0.016, crease) * 0.8);
#ifdef USE_NORMALS
  vec3 nc = texture2D(tNormal, p).xyz * 2.0 - 1.0;
  float nd = 1.0 - dot(nc, texture2D(tNormal, p - vec2(px.x, 0.0)).xyz * 2.0 - 1.0);
  nd = max(nd, 1.0 - dot(nc, texture2D(tNormal, p + vec2(px.x, 0.0)).xyz * 2.0 - 1.0));
  nd = max(nd, 1.0 - dot(nc, texture2D(tNormal, p - vec2(0.0, px.y)).xyz * 2.0 - 1.0));
  nd = max(nd, 1.0 - dot(nc, texture2D(tNormal, p + vec2(0.0, px.y)).xyz * 2.0 - 1.0));
  e = max(e, smoothstep(0.3, 0.6, nd) * 0.85);
#endif
  return e * (1.0 - smoothstep(60.0, 220.0, c));
}

// one layer of hatching: parallel tapered strokes of random length, more of them where it is darker
float hatchLayer(vec2 q, float ang, float spacing, float dark, float seed) {
  vec2 dir = vec2(cos(ang), sin(ang));
  float along = dot(q, dir);
  float across = dot(q, vec2(-dir.y, dir.x));
  across += (sNoise(vec2(along * 0.015, across * 0.04) + seed) - 0.5) * spacing * 0.7;
  float row = floor(across / spacing);
  float f = fract(across / spacing) - 0.5;
  float len = 22.0 + 34.0 * sHash(vec2(row, seed));
  float a = along + sHash(vec2(row, seed + 3.0)) * 97.0;
  float seg = floor(a / len);
  float sf = fract(a / len);
  float rnd = sHash(vec2(row * 1.7 + seg, seed + 7.0));
  float present = step(rnd, 0.3 + dark * 0.7);
  float taper = smoothstep(0.0, 0.18, sf) * smoothstep(1.0, 0.75, sf);
  float w = (0.1 + 0.22 * dark) * taper;
  return (1.0 - smoothstep(w, w + 0.14, abs(f))) * present * (0.55 + 0.45 * rnd);
}

void mainImage(const in vec4 inputColor, const in vec2 uv, const in float depth, out vec4 outputColor) {
  float S = max(resolution.y / 900.0, 0.75);          // keep strokes the same size on any screen
  vec2 q = uv * resolution / S;
  float fr = floor(time * 8.0) * boil;                // line boil: a new "drawing" 8 times a second
  vec2 jit = vec2(sHash(vec2(fr, 1.3)), sHash(vec2(fr, 7.1))) * 61.0;
  bool sky = depth > 0.99999;

  // watercolour wash that wanders a little past the drawn edges
  vec2 bleed = (vec2(sNoise(q * 0.05 + jit), sNoise(q * 0.05 + jit + 31.0)) - 0.5) * texelSize * 3.2 * S * wash;
  vec3 col = texture2D(inputBuffer, uv + bleed).rgb;
  vec2 o = texelSize * 1.5 * S;
  vec3 cl = texture2D(inputBuffer, uv - vec2(o.x, 0.0)).rgb, cr = texture2D(inputBuffer, uv + vec2(o.x, 0.0)).rgb;
  vec3 cd = texture2D(inputBuffer, uv - vec2(0.0, o.y)).rgb, cu = texture2D(inputBuffer, uv + vec2(0.0, o.y)).rgb;
  float grad = length(cr - cl) + length(cu - cd);

  // painterly grade: a touch more saturation, cool shadows, warm lights
  float lum = dot(col, vec3(0.2126, 0.7152, 0.0722));
  col = mix(vec3(lum), col, 1.0 + 0.18 * grade);
  vec3 tint = mix(vec3(0.88, 0.94, 1.12), vec3(1.06, 1.0, 0.92), smoothstep(0.04, 0.55, lum));
  col *= mix(vec3(1.0), tint, grade);

  // pigment pools along colour boundaries, the wash is uneven, and it granulates in the darks
  col *= 1.0 - smoothstep(0.05, 0.4, grad) * 0.28 * wash;
  float blot = sFbm(q * 0.0045 + 11.0);
  col *= 1.0 + (blot - 0.5) * 0.22 * wash;
  col *= 1.0 - sNoise(q * 0.65) * 0.1 * wash * (1.0 - smoothstep(0.1, 0.6, lum));

  // pencil hatching in the shadows (three layers; a hand-sized jitter each boil frame)
  float dark = 1.0 - smoothstep(0.06, 0.42, lum);
  vec2 hq = q + (jit - 30.5) * 0.04;
  float h = hatchLayer(hq, 0.9, 6.5, dark, 1.0) * smoothstep(0.12, 0.38, dark);
  h = max(h, hatchLayer(hq, -0.55, 7.5, dark, 2.0) * smoothstep(0.45, 0.72, dark));
  h = max(h, hatchLayer(hq, 0.15, 5.5, dark, 3.0) * smoothstep(0.78, 0.97, dark));
  // a light coloured-pencil layer over the lit areas too, so nothing reads as a flat fill
  h = max(h, hatchLayer(hq, 1.05, 9.0, 0.0, 4.0) * 0.22 * (1.0 - smoothstep(0.7, 1.2, lum)));
  float c = sky ? 1e4 : sDist(uv);
  h *= hatch * (1.0 - smoothstep(50.0, 180.0, c)) * (0.7 + 0.3 * sNoise(q * vec2(1.3, 0.35)));
  col = mix(col, col * mix(inkColor * 2.2, vec3(0.45), 0.5), clamp(h, 0.0, 1.0) * 0.75);

  // outlines: two unsteady pen passes over the same edges, graphite grain along the stroke
  vec2 px = texelSize * thickness * S;
  vec2 w1 = (vec2(sNoise(q * 0.03 + jit), sNoise(q * 0.03 + jit + 17.0)) - 0.5) * texelSize * 2.6 * S;
  vec2 w2 = (vec2(sNoise(q * 0.047 + jit + 5.0), sNoise(q * 0.047 + jit + 23.0)) - 0.5) * texelSize * 4.0 * S;
  float e = max(edgeAt(uv + w1, px), edgeAt(uv + w2, px * 0.75) * 0.6);
  e *= 0.62 + 0.38 * sNoise(q * vec2(0.8, 0.22) + jit);
  vec3 ink = mix(inkColor, col * 0.28, 0.4);
  col = mix(col, ink, clamp(e, 0.0, 1.0) * inkStrength);

  // paper: warm stock, the tooth catches pigment, faint long fibres
  float g = sNoise(q * 0.6) * 0.45 + sNoise(q * 0.17 + 3.0) * 0.35 + sNoise(q * vec2(0.03, 0.42) + 9.0) * 0.2;
  col *= mix(vec3(1.0), vec3(1.0, 0.965, 0.9), clamp(paper * 3.0, 0.0, 1.0));
  col *= 1.0 + (g - 0.5) * paper * 1.6;
  outputColor = vec4(col, inputColor.a);
}
`;

export class SketchEffect extends Effect {
  constructor({
    inkColor = "#2a2233", inkStrength = 0.9, thickness = 1.2, hatch = 1, wash = 1, paper = 0.12, grade = 1, boil = 1,
    normals = null as THREE.Texture | null,
  } = {}) {
    super("SketchEffect", SKETCH, {
      attributes: EffectAttribute.CONVOLUTION | EffectAttribute.DEPTH,
      defines: normals ? new Map([["USE_NORMALS", "1"]]) : new Map(),
      uniforms: new Map<string, THREE.Uniform>([
        ["inkColor", new THREE.Uniform(new THREE.Color(inkColor))],
        ["inkStrength", new THREE.Uniform(inkStrength)],
        ["thickness", new THREE.Uniform(thickness)],
        ["hatch", new THREE.Uniform(hatch)],
        ["wash", new THREE.Uniform(wash)],
        ["paper", new THREE.Uniform(paper)],
        ["grade", new THREE.Uniform(grade)],
        ["boil", new THREE.Uniform(boil)],
        ["tNormal", new THREE.Uniform(normals)],
      ]),
    });
  }
}

type SProps = { inkStrength?: number; thickness?: number; hatch?: number; wash?: number; paper?: number; grade?: number; boil?: number; inkColor?: string };
export const Sketch = forwardRef<SketchEffect, SProps>(function Sketch(
  { inkStrength = 0.9, thickness = 1.2, hatch = 1, wash = 1, paper = 0.12, grade = 1, boil = 1, inkColor = "#2a2233" }, ref,
) {
  const { normalPass } = useContext(EffectComposerContext);
  const normals = normalPass?.texture ?? null;
  const effect = useMemo(
    () => new SketchEffect({ inkStrength, thickness, hatch, wash, paper, grade, boil, inkColor, normals }),
    [inkStrength, thickness, hatch, wash, paper, grade, boil, inkColor, normals],
  );
  useEffect(() => () => effect.dispose(), [effect]);
  return <primitive ref={ref} object={effect} dispose={null} />;
});

type KProps = { radius?: number; sharpness?: number; spread?: number };
export const Kuwahara = forwardRef<KuwaharaEffect, KProps>(function Kuwahara({ radius = 3, sharpness = 0.6, spread = 1 }, ref) {
  const effect = useMemo(() => new KuwaharaEffect({ radius, sharpness, spread }), [radius, sharpness, spread]);
  useEffect(() => () => effect.dispose(), [effect]);
  return <primitive ref={ref} object={effect} dispose={null} />;
});

type IProps = { inkStrength?: number; thickness?: number; paper?: number; grade?: number; inkColor?: string };
export const InkPaper = forwardRef<InkPaperEffect, IProps>(function InkPaper(
  { inkStrength = 0.85, thickness = 1, paper = 0.09, grade = 1, inkColor = "#2b2130" }, ref,
) {
  const { normalPass } = useContext(EffectComposerContext);
  const normals = normalPass?.texture ?? null;
  const effect = useMemo(
    () => new InkPaperEffect({ inkStrength, thickness, paper, grade, inkColor, normals }),
    [inkStrength, thickness, paper, grade, inkColor, normals],
  );
  useEffect(() => () => effect.dispose(), [effect]);
  return <primitive ref={ref} object={effect} dispose={null} />;
});

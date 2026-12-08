// Painted toon materials for the island.
// Every MeshStandardMaterial in island.glb gets a MeshToonMaterial twin with:
//  - three light bands (cool shadow, mid tone, warm light) whose edges wobble with world-space
//    brush noise, so the terminator reads as a painted edge, not a CG gradient;
//  - albedo broken up by low-frequency colour variation and directional brush-stroke texture
//    (triplanar, along the surface), like gouache on a toy model;
//  - emissive kept as is (the site pulses emissiveIntensity on EMIT_* materials).
// The original materials are kept so the "Classic" look can switch back at runtime.
// In VR (headset or the desktop VR preview) there are no screen passes, so the hand-drawn look moves into
// the materials: world-space pencil hatching in the shade (uHatch) and inverted-hull ink outlines
// (applySketch). Both cost little per eye.
import * as THREE from "three";
import type { Look } from "@/state/store";

export const paintUniforms = {
  uBrush: { value: 0.11 },        // how far brush noise pushes the band edges
  uVar: { value: 0.12 },          // albedo colour variation
  uStroke: { value: 0.13 },       // brush-stroke texture strength
  uShadowTint: { value: new THREE.Color(0.36, 0.39, 0.56) },
  uMidTint: { value: new THREE.Color(0.74, 0.73, 0.79) },
  uLightTint: { value: new THREE.Color(1.0, 0.97, 0.92) },
  uHatch: { value: 0 },           // material hatching (VR only: the screen sketch pass does it otherwise)
  uHatchInk: { value: new THREE.Color(0.33, 0.27, 0.42) },
};

const NOISE = /* glsl */ `
float pHash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float pNoise(vec3 x) {
  vec3 i = floor(x); vec3 f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(pHash(i), pHash(i + vec3(1, 0, 0)), f.x), mix(pHash(i + vec3(0, 1, 0)), pHash(i + vec3(1, 1, 0)), f.x), f.y),
             mix(mix(pHash(i + vec3(0, 0, 1)), pHash(i + vec3(1, 0, 1)), f.x), mix(pHash(i + vec3(0, 1, 1)), pHash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}
float pFbm(vec3 p) { return pNoise(p) * 0.55 + pNoise(p * 2.03 + 11.7) * 0.3 + pNoise(p * 4.1 + 3.1) * 0.15; }
// brush strokes: noise stretched along one surface axis, blended triplanar by the world normal
float pStrokes(vec3 p, vec3 n) {
  vec3 w = pow(abs(n), vec3(4.0)); w /= (w.x + w.y + w.z);
  float sx = pNoise(vec3(p.y * 7.0, p.z * 1.6, 0.0));
  float sy = pNoise(vec3(p.x * 1.6, p.z * 7.0, 5.0));
  float sz = pNoise(vec3(p.x * 7.0, p.y * 1.6, 9.0));
  return sx * w.x + sy * w.y + sz * w.z;
}
`;

const PARS_VERT = /* glsl */ `
varying vec3 vPaintPos;
varying vec3 vPaintNrm;
`;

const PARS_FRAG = /* glsl */ `
varying vec3 vPaintPos;
varying vec3 vPaintNrm;
uniform float uBrush, uVar, uStroke, uHatch;
uniform vec3 uShadowTint, uMidTint, uLightTint, uHatchInk;
${NOISE}
// one set of wobbly pencil lines on a surface plane; anti-aliased, fades out where it would shimmer
float hatchLine(vec2 p, vec2 dir, float freq, float width) {
  float c = dot(p, dir) * freq + (pNoise(vec3(p * 2.5, 1.0)) - 0.5) * 0.7;
  float d = abs(fract(c) - 0.5);
  float fw = fwidth(c);
  return (1.0 - smoothstep(width - fw, width + fw, d)) * (1.0 - smoothstep(0.2, 0.5, fw));
}
float hatchPlane(vec2 p, float dark) {
  float h = hatchLine(p, vec2(0.7071, 0.7071), 10.0, 0.06 + 0.16 * dark) * smoothstep(0.12, 0.38, dark);
  h = max(h, hatchLine(p, vec2(0.7071, -0.7071), 12.0, 0.05 + 0.14 * dark) * smoothstep(0.45, 0.72, dark));
  h = max(h, hatchLine(p, vec2(1.0, 0.0), 14.0, 0.05 + 0.12 * dark) * smoothstep(0.78, 0.97, dark));
  h = max(h, hatchLine(p, vec2(0.5, 0.866), 8.0, 0.035) * 0.25);   // faint coloured pencil on the lit side
  float br = pNoise(vec3(p * vec2(1.4, 5.0), 7.0));                 // break the lines into strokes
  return h * smoothstep(0.22, 0.42, br + dark * 0.3);
}
vec3 getGradientIrradiance(vec3 normal, vec3 lightDirection) {
  float x = dot(normal, lightDirection) * 0.5 + 0.5;
  x += (pFbm(vPaintPos * 1.3) - 0.5) * 2.0 * uBrush;
  float a = smoothstep(0.43, 0.47, x);
  float b = smoothstep(0.7, 0.74, x);
  return mix(mix(uShadowTint, uMidTint, a), uLightTint, b);
}
`;

function inject(shader: THREE.WebGLProgramParametersWithUniforms) {
  Object.assign(shader.uniforms, paintUniforms);
  shader.vertexShader = shader.vertexShader
    .replace("#include <common>", "#include <common>\n" + PARS_VERT)
    .replace(
      "#include <project_vertex>",
      "#include <project_vertex>\n  vPaintPos = (modelMatrix * vec4(transformed, 1.0)).xyz;\n  vPaintNrm = normalize(mat3(modelMatrix) * objectNormal);",
    );
  shader.fragmentShader = shader.fragmentShader
    .replace("#include <gradientmap_pars_fragment>", PARS_FRAG)
    .replace(
      "#include <color_fragment>",
      `#include <color_fragment>
  {
    float v = pFbm(vPaintPos * 0.28);
    float h = pNoise(vPaintPos * 0.6 + 21.0);
    diffuseColor.rgb *= 1.0 + (v - 0.5) * 2.0 * uVar;
    diffuseColor.rgb += (h - 0.5) * uVar * vec3(0.35, 0.12, -0.3);
    float s = pStrokes(vPaintPos, normalize(vPaintNrm));
    diffuseColor.rgb *= 1.0 + (s - 0.5) * 2.0 * uStroke;
    diffuseColor.rgb = max(diffuseColor.rgb, 0.0);
  }`,
    )
    .replace(
      "#include <opaque_fragment>",
      `if (uHatch > 0.0) {
    float lum = dot(outgoingLight, vec3(0.2126, 0.7152, 0.0722));
    float dark = 1.0 - smoothstep(0.06, 0.45, lum);
    vec3 n = normalize(vPaintNrm);
    vec3 w = pow(abs(n), vec3(4.0)); w /= (w.x + w.y + w.z);
    float h = w.x * hatchPlane(vPaintPos.zy, dark) + w.y * hatchPlane(vPaintPos.xz, dark) + w.z * hatchPlane(vPaintPos.xy, dark);
    outgoingLight = mix(outgoingLight, outgoingLight * uHatchInk * 1.6, clamp(h, 0.0, 1.0) * 0.7 * uHatch);
    outgoingLight *= 1.0 + (pNoise(vPaintPos * 37.0) - 0.5) * 0.07 * uHatch;   // paper tooth
    // the screen pass's grade: a touch more saturation, cool shadows, warm lights
    vec3 graded = mix(vec3(lum), outgoingLight, 1.16);
    graded *= mix(vec3(0.9, 0.95, 1.1), vec3(1.05, 1.0, 0.93), smoothstep(0.04, 0.55, lum));
    outgoingLight = mix(outgoingLight, max(graded, 0.0), uHatch);
  }
  #include <opaque_fragment>`,
    );
}

/** Toon twin of a glTF material. Glass becomes a plain see-through tint (transmission is costly). */
function toToon(src: THREE.Material): THREE.Material {
  const s = src as THREE.MeshStandardMaterial & THREE.MeshPhysicalMaterial;
  if (!s.isMeshStandardMaterial) return src;
  const glass = s.name === "Glass" || (s.transmission ?? 0) > 0;
  const t = new THREE.MeshToonMaterial({
    name: s.name,
    color: s.color.clone(),
    map: s.map,
    emissive: s.emissive.clone(),
    emissiveIntensity: s.emissiveIntensity,
    emissiveMap: s.emissiveMap,
    alphaMap: s.alphaMap,
    transparent: glass || s.transparent,
    opacity: glass ? 0.38 : s.opacity,
    depthWrite: glass ? false : s.depthWrite,
    side: s.side,
    alphaTest: s.alphaTest,
    vertexColors: s.vertexColors,
  });
  t.userData.paintOf = s;
  t.onBeforeCompile = inject;
  t.customProgramCacheKey = () => "island-paint-2";
  return t;
}

const twins = new WeakMap<THREE.Material, THREE.Material>();
const twinOf = (m: THREE.Material) => {
  let t = twins.get(m);
  if (!t) { t = toToon(m); twins.set(m, t); }
  return t;
};

/** Gives every mesh under root its painted material (look "painted"/"toon") or its original ("classic"). */
export function applyLook(root: THREE.Object3D, look: Look) {
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    const orig = (m.userData.__origMat ??= m.material) as THREE.Material | THREE.Material[];
    if (look === "classic") m.material = orig;
    else m.material = Array.isArray(orig) ? orig.map(twinOf) : twinOf(orig);
  });
}

/** Both versions of a material (so pulsing code can drive the one on screen and its twin together). */
export function materialPair(m: THREE.Material): THREE.Material[] {
  const t = twins.get(m);
  return t && t !== m ? [m, t] : [m];
}

// ---- VR ink outlines: an inverted hull per mesh (back faces pushed out along smoothed normals)
const OUTLINE = new THREE.ShaderMaterial({
  name: "island-ink",
  side: THREE.BackSide,
  uniforms: { uInk: { value: new THREE.Color(0.17, 0.13, 0.2) }, uWidth: { value: 0.0032 } },
  vertexShader: /* glsl */ `
    attribute vec3 outlineNormal;
    uniform float uWidth;
    float oHash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
    float oNoise(vec3 x) {
      vec3 i = floor(x); vec3 f = fract(x); f = f * f * (3.0 - 2.0 * f);
      return mix(mix(mix(oHash(i), oHash(i + vec3(1, 0, 0)), f.x), mix(oHash(i + vec3(0, 1, 0)), oHash(i + vec3(1, 1, 0)), f.x), f.y),
                 mix(mix(oHash(i + vec3(0, 0, 1)), oHash(i + vec3(1, 0, 1)), f.x), mix(oHash(i + vec3(0, 1, 1)), oHash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
    }
    void main() {
      vec4 wp = modelMatrix * vec4(position, 1.0);
      vec3 wn = normalize(mat3(modelMatrix) * outlineNormal);
      float d = -(viewMatrix * wp).z;
      // about the same thickness on screen near and far; the pen pressure varies along the line
      float w = uWidth * clamp(d, 0.8, 70.0) * (0.55 + 0.9 * oNoise(wp.xyz * 2.2));
      wp.xyz += wn * w;
      gl_Position = projectionMatrix * viewMatrix * wp;
    }`,
  fragmentShader: /* glsl */ `
    uniform vec3 uInk;
    void main() { gl_FragColor = vec4(uInk, 1.0); }`,
});

/** Normals averaged over vertices that share a position, so the hull does not crack at hard edges. */
function outlineNormals(g: THREE.BufferGeometry) {
  if (g.getAttribute("outlineNormal") || !g.getAttribute("normal")) return;
  const pos = g.getAttribute("position"), nrm = g.getAttribute("normal");
  const sum = new Map<string, THREE.Vector3>();
  const key = (i: number) => `${Math.round(pos.getX(i) * 1e3)},${Math.round(pos.getY(i) * 1e3)},${Math.round(pos.getZ(i) * 1e3)}`;
  for (let i = 0; i < pos.count; i++) {
    const k = key(i);
    const v = sum.get(k) ?? sum.set(k, new THREE.Vector3()).get(k)!;
    v.x += nrm.getX(i); v.y += nrm.getY(i); v.z += nrm.getZ(i);
  }
  const out = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const v = sum.get(key(i))!; const l = v.length() || 1;
    out[i * 3] = v.x / l; out[i * 3 + 1] = v.y / l; out[i * 3 + 2] = v.z / l;
  }
  g.setAttribute("outlineNormal", new THREE.BufferAttribute(out, 3));
}

const noRaycast = () => {};

/** VR hand-drawn look in the materials: hatching (painted only) and ink outlines (painted and toon). */
export function applySketch(root: THREE.Object3D, look: Look, on: boolean) {
  paintUniforms.uHatch.value = on && look === "painted" ? 1 : 0;
  const ink = on && look !== "classic";
  if (ink && !root.userData.__inked) {
    root.userData.__inked = true;
    const meshes: THREE.Mesh[] = [];
    root.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && !m.userData.__ink) meshes.push(m); });
    for (const m of meshes) {
      const mats = Array.isArray(m.material) ? m.material : [m.material];
      if (mats.some((x) => x.transparent)) continue;
      outlineNormals(m.geometry);
      const hull = new THREE.Mesh(m.geometry, OUTLINE);
      hull.name = `${m.name}__ink`;
      hull.userData.__ink = true;
      hull.raycast = noRaycast;
      hull.castShadow = false; hull.receiveShadow = false;
      m.add(hull);
    }
  }
  root.traverse((o) => { if (o.userData.__ink) o.visible = ink; });
}

// Painted toon materials for the island.
// Every MeshStandardMaterial in island.glb gets a MeshToonMaterial twin with:
//  - three light bands (cool shadow, mid tone, warm light) whose edges wobble with world-space
//    brush noise, so the terminator reads as a painted edge, not a CG gradient;
//  - albedo broken up by low-frequency colour variation and directional brush-stroke texture
//    (triplanar, along the surface), like gouache on a toy model;
//  - emissive kept as is (the site pulses emissiveIntensity on EMIT_* materials).
// The original materials are kept so the "Classic" look can switch back at runtime.
import * as THREE from "three";
import type { Look } from "@/state/store";

export const paintUniforms = {
  uBrush: { value: 0.11 },        // how far brush noise pushes the band edges
  uVar: { value: 0.12 },          // albedo colour variation
  uStroke: { value: 0.13 },       // brush-stroke texture strength
  uShadowTint: { value: new THREE.Color(0.36, 0.39, 0.56) },
  uMidTint: { value: new THREE.Color(0.74, 0.73, 0.79) },
  uLightTint: { value: new THREE.Color(1.0, 0.97, 0.92) },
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
uniform float uBrush, uVar, uStroke;
uniform vec3 uShadowTint, uMidTint, uLightTint;
${NOISE}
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
  t.customProgramCacheKey = () => "island-paint-1";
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

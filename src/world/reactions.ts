// Click reactions: every tagged prop responds like a small physical toy.
// Each reaction is an analytic damped spring (no physics engine, cheap and stable).
import * as THREE from "three";
import { sfx } from "./audio";

type Base = { pos: THREE.Vector3; rot: THREE.Euler; scale: THREE.Vector3 };
type Active = { obj: THREE.Object3D; kind: string; t0: number; dir: number };

const active = new Map<THREE.Object3D, Active>();
const DUR: Record<string, number> = { hop: 0.9, launch: 2.2, spin: 1.2, glow: 1.6, press: 0.8, jiggle: 0.7 };

// group the 21 Blender tags into 7 motions
const FAMILY: Record<string, string> = {
  squash: "squash", pop: "squash", stack: "squash", creak: "squash", pulse: "squash", tumble: "squash",
  sway: "sway", nudge: "sway", swing: "sway", petals: "sway", beam: "sway", bob: "sway",
  hop: "hop", flap: "hop", reel: "hop",
  launch: "launch",
  spin: "spin", churn: "spin", dance: "spin", drive: "spin", roll: "spin",
  punch: "punch",
  glow: "glow",
};

function base(o: THREE.Object3D): Base {
  if (!o.userData.__base) o.userData.__base = { pos: o.position.clone(), rot: o.rotation.clone(), scale: o.scale.clone() };
  return o.userData.__base as Base;
}

/** distance from the object's pivot to the centre of its mesh (cached) */
function pivotOffset(o: THREE.Object3D) {
  if (o.userData.__pivotOff === undefined) {
    const box = new THREE.Box3().setFromObject(o);
    const c = box.getCenter(new THREE.Vector3());
    o.userData.__pivotOff = box.isEmpty() ? 0 : c.distanceTo(o.getWorldPosition(new THREE.Vector3()));
  }
  return o.userData.__pivotOff as number;
}

export function trigger(o: THREE.Object3D, kind: string, now: number) {
  base(o);
  let fam = FAMILY[kind] ?? "squash";
  // a whole landmark only gets a gentle press; its parts do the big moves
  if (o.name.startsWith("INT_")) fam = "press";
  // rotating or scaling around a far-away pivot would fling the mesh across the island
  else if (fam !== "glow" && pivotOffset(o) > 1.2) fam = "jiggle";
  active.set(o, { obj: o, kind: fam, t0: now, dir: Math.random() < 0.5 ? -1 : 1 });
  sfx(fam);
}

const spring = (t: number, k = 5, w = 16) => Math.exp(-k * t) * Math.sin(w * t);

export function updateReactions(now: number) {
  for (const a of active.values()) {
    const t = now - a.t0; const b = base(a.obj); const o = a.obj;
    const dur = DUR[a.kind] ?? 1.4;
    if (t > dur) {
      o.position.copy(b.pos); o.rotation.copy(b.rot); o.scale.copy(b.scale);
      if (a.kind === "glow") setGlow(o, 1);
      active.delete(o); continue;
    }
    switch (a.kind) {
      case "squash": {
        const s = 0.28 * spring(t, 5, 18);
        o.scale.set(b.scale.x * (1 + s), b.scale.y * (1 - s), b.scale.z * (1 + s));
        break;
      }
      case "sway": {
        const r = 0.22 * spring(t, 3.5, 11) * a.dir;
        o.rotation.set(b.rot.x + r * 0.5, b.rot.y, b.rot.z + r);
        break;
      }
      case "press": {
        const s = 0.05 * spring(t, 6, 16);
        o.scale.set(b.scale.x * (1 + s), b.scale.y * (1 - s), b.scale.z * (1 + s));
        break;
      }
      case "jiggle": {
        const j = 0.12 * spring(t, 6, 22);
        o.position.set(b.pos.x + j * a.dir, b.pos.y + Math.abs(j) * 0.5, b.pos.z);
        break;
      }
      case "hop": {
        const h = Math.max(0, Math.sin((Math.PI * t) / 0.55)) * (t < 0.55 ? 0.6 : 0);
        const sq = t > 0.55 ? 0.2 * spring(t - 0.55, 7, 20) : 0;
        o.position.set(b.pos.x, b.pos.y + h, b.pos.z);
        o.scale.set(b.scale.x * (1 + sq), b.scale.y * (1 - sq), b.scale.z * (1 + sq));
        break;
      }
      case "launch": {
        // short hover-and-settle, like a toy lifted off its pad
        const up = t < 1.0 ? Math.sin((t / 1.0) * Math.PI * 0.5) * 2.2 : 2.2 * Math.max(0, 1 - (t - 1.0) / 1.2) ** 2;
        o.position.set(b.pos.x, b.pos.y + up, b.pos.z);
        o.rotation.set(b.rot.x, b.rot.y + Math.sin(t * 2) * 0.3, b.rot.z);
        break;
      }
      case "spin": {
        const e = 1 - Math.pow(1 - Math.min(1, t / dur), 3);
        o.rotation.set(b.rot.x, b.rot.y + e * Math.PI * 2 * a.dir, b.rot.z);
        break;
      }
      case "punch": {
        const p = 0.6 * spring(t, 6, 14);
        o.position.set(b.pos.x + p, b.pos.y + Math.abs(p) * 0.3, b.pos.z);
        o.rotation.set(b.rot.x, b.rot.y, b.rot.z + p * 0.4);
        break;
      }
      case "glow": {
        setGlow(o, 1 + 5 * Math.exp(-2.5 * t));
        const s = 0.12 * spring(t, 5, 16);
        o.scale.set(b.scale.x * (1 + s), b.scale.y * (1 + s), b.scale.z * (1 + s));
        break;
      }
    }
  }
}

function setGlow(o: THREE.Object3D, k: number) {
  o.traverse((c) => {
    const m = (c as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined;
    if (m && "emissiveIntensity" in m && m.name?.startsWith("EMIT")) {
      if (m.userData.__ei === undefined) m.userData.__ei = m.emissiveIntensity;
      m.emissiveIntensity = (m.userData.__ei as number) * k;
    }
  });
}

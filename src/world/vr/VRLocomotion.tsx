"use client";
// VR movement for Meta Quest and other headsets with thumbsticks.
//   - Push a thumbstick forward: a curved arc shows where you will land. Let go to teleport.
//     The arc is cyan on walkable ground and red where you cannot stand (water, walls, buildings).
//   - Flick a thumbstick left or right: snap turn 30 degrees, turning around your head, not the room centre.
// Teleport targets are the island's own ground meshes (no extra colliders): any surface facing
// mostly up that is not part of a landmark. vrNav.goTo(slug) lands you next to a landmark.
// Desktop preview (store.vrSim, no headset): click to lock the mouse and look around, hold the right
// mouse button to aim the same arc from where you look, release to teleport. Q / E snap turn.
import { useFrame, useThree } from "@react-three/fiber";
import { XROrigin, useXR, useXRInputSourceState } from "@react-three/xr";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { island, useIsland } from "@/state/store";
import { hammerState } from "../HammerFlight";
import { registry, landmarkOf, landmarkAnchor } from "../registry";
import { uiSound } from "../audio";

export const VR_START = new THREE.Vector3(0, 5.45, 6); // the plaza in the middle of the island
const SNAP = THREE.MathUtils.degToRad(30);
const SPEED = 13;        // launch speed of the arc (m/s); about 17 m of reach on flat ground
const GRAVITY = 9.8;
const STEPS = 42;
const STEP_T = 0.045;
const Y = new THREE.Vector3(0, 1, 0);

type Origin = THREE.Group;
const nav = { origin: null as Origin | null, head: null as THREE.Camera | null };

let groundCache: THREE.Object3D[] | null = null;
/** every island mesh you may stand on (landmarks excluded) */
function ground(): THREE.Object3D[] {
  if (groundCache && groundCache.length) return groundCache;
  const out: THREE.Object3D[] = [];
  registry.named.forEach((o) => { if ((o as THREE.Mesh).isMesh && !landmarkOf(o) && o.visible) out.push(o); });
  groundCache = registry.ready ? out : null;
  return out;
}

const tmp = { head: new THREE.Vector3(), off: new THREE.Vector3(), n: new THREE.Vector3() };
const down = new THREE.Raycaster();

/** move the origin so the visitor's head ends up above `p` (feet on p.y) */
function landAt(p: THREE.Vector3) {
  const { origin, head } = nav;
  if (!origin || !head) return;
  head.getWorldPosition(tmp.head);
  origin.position.x += p.x - tmp.head.x;
  origin.position.z += p.z - tmp.head.z;
  origin.position.y = p.y;
}

/** turn the visitor `a` radians around their head */
function turn(a: number) {
  const { origin, head } = nav;
  if (!origin || !head) return;
  head.getWorldPosition(tmp.head);
  tmp.off.copy(origin.position).sub(tmp.head).applyAxisAngle(Y, a);
  origin.position.copy(tmp.head).add(tmp.off);
  origin.rotation.y += a;
}

/** face a world point (yaw only) */
function face(p: THREE.Vector3) {
  const { origin, head } = nav;
  if (!origin || !head) return;
  head.getWorldPosition(tmp.head);
  const dir = head.getWorldDirection(new THREE.Vector3());
  const now = Math.atan2(dir.x, dir.z);
  const want = Math.atan2(p.x - tmp.head.x, p.z - tmp.head.z);
  turn(want - now);
}

/** highest walkable point under (x, z), or null over water */
function groundAt(x: number, z: number, fromY = 60): THREE.Vector3 | null {
  down.set(new THREE.Vector3(x, fromY, z), new THREE.Vector3(0, -1, 0));
  down.far = fromY + 5;
  const hits = down.intersectObjects(ground(), false);
  const h = hits.find((x) => x.face && tmp.n.copy(x.face.normal).transformDirection(x.object.matrixWorld).y > 0.6);
  return h ? h.point.clone() : null;
}

export const vrNav = {
  /** stand next to a landmark, facing it */
  goTo(slug: string) {
    const a = landmarkAnchor(slug);
    if (!a) return;
    const away = new THREE.Vector3(VR_START.x - a.center.x, 0, VR_START.z - a.center.z);
    if (away.lengthSq() < 1) away.set(0, 0, 1);
    away.normalize();
    for (const extra of [1.5, 3, 5, 8]) {
      const d = Math.min(a.radius * 0.8, 14) + extra;
      const g = groundAt(a.center.x + away.x * d, a.center.z + away.z * d, a.top.y + 10);
      if (g) { landAt(g); face(a.center); return; }
    }
  },
  home() { landAt(VR_START); },
};

export default function VRLocomotion() {
  const origin = useRef<Origin>(null);
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const gl = useThree((s) => s.gl);
  const session = useXR((s) => s.session);
  const sim = useIsland((s) => s.vrSim);
  const left = useXRInputSourceState("controller", "left");
  const right = useXRInputSourceState("controller", "right");

  // arc line + landing ring, built once
  const arc = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array((STEPS + 1) * 3), 3));
    const mat = new THREE.LineBasicMaterial({ color: "#7ff3ff", transparent: true, opacity: 0.9, depthTest: false });
    const line = new THREE.Line(geo, mat);
    line.frustumCulled = false; line.renderOrder = 999; line.visible = false;
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.28, 0.4, 40).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: "#7ff3ff", transparent: true, opacity: 0.85, depthTest: false }),
    );
    ring.renderOrder = 999; ring.visible = false;
    return { line, ring, geo, mat };
  }, []);

  const hand = useRef({
    left: { aiming: false, turned: false, hit: null as THREE.Vector3 | null },
    right: { aiming: false, turned: false, hit: null as THREE.Vector3 | null },
    mouse: { aiming: false, turned: false, hit: null as THREE.Vector3 | null },
  });
  // desktop preview: look angles (relative to the origin's yaw) and the right mouse button
  const look = useRef({ yaw: 0, pitch: 0, rmb: false });
  // where you stood before lifting the hammer, so you can be put back there when it lands
  const flySave = useRef<{ pos: THREE.Vector3; rotY: number } | null>(null);

  useEffect(() => { nav.origin = origin.current; nav.head = camera; }, [camera]);

  // each new session (or desktop preview) starts on the plaza, looking at the island
  useEffect(() => {
    if (!session && !sim) return;
    groundCache = null;
    const o = origin.current;
    if (o) { o.position.copy(VR_START); o.rotation.set(0, 0, 0); }
    look.current = { yaw: 0, pitch: 0, rmb: false };
  }, [session, sim]);

  // desktop preview: eye-level camera, mouse look (pointer lock), right-click teleport, Q / E snap turn
  useEffect(() => {
    if (!sim || session) return;
    const el = gl.domElement;
    // restore the desktop lens on exit. Never capture it from a camera that is already in preview
    // mode (if this effect re-runs mid-preview it would "save" the VR lens and keep it after exit).
    const saved = camera.fov === 70 ? { fov: 32, near: 0.5 } : { fov: camera.fov, near: camera.near };
    camera.fov = 70; camera.near = 0.05; camera.updateProjectionMatrix();
    const locked = () => document.pointerLockElement === el;
    const move = (e: MouseEvent) => {
      if (!locked()) return;
      const l = look.current;
      l.yaw -= e.movementX * 0.0022;
      l.pitch = THREE.MathUtils.clamp(l.pitch - e.movementY * 0.0022, -1.35, 1.35);
    };
    const down = (e: MouseEvent) => {
      if (e.button === 2) { look.current.rmb = true; e.preventDefault(); }
      else if (e.button === 0 && !locked()) el.requestPointerLock?.();
    };
    const up = (e: MouseEvent) => { if (e.button === 2) look.current.rmb = false; };
    const menu = (e: Event) => e.preventDefault();
    const key = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (island.get().phase === "fly") return; // Q / E fly up and down while holding the hammer
      if (e.key === "q" || e.key === "Q") { turn(SNAP); uiSound("toggle", { gain: 0.6 }); }
      if (e.key === "e" || e.key === "E") { turn(-SNAP); uiSound("toggle", { gain: 0.6 }); }
    };
    el.addEventListener("mousedown", down);
    window.addEventListener("mouseup", up);
    window.addEventListener("mousemove", move);
    el.addEventListener("contextmenu", menu);
    window.addEventListener("keydown", key);
    return () => {
      el.removeEventListener("mousedown", down);
      window.removeEventListener("mouseup", up);
      window.removeEventListener("mousemove", move);
      el.removeEventListener("contextmenu", menu);
      window.removeEventListener("keydown", key);
      if (locked()) document.exitPointerLock();
      camera.fov = saved.fov; camera.near = saved.near; camera.updateProjectionMatrix();
    };
  }, [sim, session, camera, gl]);

  const ray = useMemo(() => ({ rc: new THREE.Raycaster(), m: new THREE.Matrix4(), p: new THREE.Vector3(), v: new THREE.Vector3(), q: new THREE.Vector3(), d: new THREE.Vector3(), e: new THREE.Euler(0, 0, 0, "YXZ") }), []);

  /** trace the teleport arc from ray.p along ray.m's forward axis; returns the landing point or null */
  const aim = () => {
    ray.v.set(0, 0, -1).transformDirection(ray.m).multiplyScalar(SPEED);
    const pos = arc.geo.attributes.position as THREE.BufferAttribute;
    pos.setXYZ(0, ray.p.x, ray.p.y, ray.p.z);
    let found: THREE.Vector3 | null = null;
    let n = 1;
    for (; n <= STEPS; n++) {
      ray.q.copy(ray.p);
      ray.p.addScaledVector(ray.v, STEP_T);
      ray.v.y -= GRAVITY * STEP_T;
      ray.d.copy(ray.p).sub(ray.q);
      const len = ray.d.length();
      ray.rc.set(ray.q, ray.d.normalize()); ray.rc.far = len;
      const hit = ray.rc.intersectObjects(ground(), false)[0];
      if (hit) {
        pos.setXYZ(n, hit.point.x, hit.point.y, hit.point.z);
        const up = hit.face ? tmp.n.copy(hit.face.normal).transformDirection(hit.object.matrixWorld).y : 0;
        if (up > 0.6) found = hit.point.clone();
        break;
      }
      pos.setXYZ(n, ray.p.x, ray.p.y, ray.p.z);
      if (ray.p.y < -1) break; // fell into the sea
    }
    arc.geo.setDrawRange(0, Math.min(n + 1, STEPS + 1));
    pos.needsUpdate = true;
    arc.mat.color.set(found ? "#7ff3ff" : "#ff7a7a");
    arc.line.visible = true;
    arc.ring.visible = !!found;
    if (found) arc.ring.position.copy(found).add(new THREE.Vector3(0, 0.03, 0));
    return found;
  };

  useFrame((_, __, frame?: XRFrame) => {
    const o = origin.current;
    if ((!session && !sim) || !o) { arc.line.visible = arc.ring.visible = false; return; }
    let drawn = false;

    // holding the hammer (VR preview or headset): you fly with it. Your feet are set so your head sits
    // just behind its handle and a little to its left (it is in your right hand), facing its heading.
    // When it is back on its stand you return to where you stood before lifting it.
    const ham = registry.named.get("prop_mjolnir");
    if (hammerState.active && ham) {
      if (!flySave.current) { flySave.current = { pos: o.position.clone(), rotY: o.rotation.y }; look.current.yaw = 0; look.current.pitch = 0; }
      const yaw = hammerState.yaw, fx = -Math.sin(yaw), fz = -Math.cos(yaw), rx = Math.cos(yaw), rz = -Math.sin(yaw);
      const back = 1.75 * ham.scale.x / 2.5;
      o.position.set(ham.position.x - fx * back - rx * 0.5, ham.position.y + 0.55 - 1.6, ham.position.z - fz * back - rz * 0.5);
      o.rotation.y = yaw;
    } else if (flySave.current) {
      o.position.copy(flySave.current.pos); o.rotation.y = flySave.current.rotY; flySave.current = null;
    }

    // desktop preview: the camera is the head, 1.6 m above the origin
    if (sim && !session) {
      const l = look.current;
      camera.position.set(o.position.x, o.position.y + 1.6, o.position.z);
      camera.quaternion.setFromEuler(ray.e.set(l.pitch, o.rotation.y + l.yaw, 0));
      camera.updateMatrixWorld();
      const h = hand.current.mouse;
      if (l.rmb) {
        // the "hand" sits a little below and right of the eyes, pointing where you look
        ray.m.copy(camera.matrixWorld);
        ray.p.set(0.15, -0.35, -0.2).applyMatrix4(camera.matrixWorld);
        h.aiming = true;
        h.hit = aim();
        drawn = true;
      } else if (h.aiming) {
        h.aiming = false;
        if (h.hit) { landAt(h.hit); uiSound("whoosh", { gain: 0.5, rate: 1.3 }); }
        h.hit = null;
      }
      if (!drawn) arc.line.visible = arc.ring.visible = false;
      return;
    }

    const ref = gl.xr.getReferenceSpace();
    for (const side of ["left", "right"] as const) {
      const st = side === "left" ? left : right;
      const h = hand.current[side];
      const stick = st?.gamepad?.["xr-standard-thumbstick"];
      const x = stick?.xAxis ?? 0, y = stick?.yAxis ?? 0;

      // snap turn, once per flick
      if (!h.aiming) {
        if (!h.turned && Math.abs(x) > 0.7 && Math.abs(x) > Math.abs(y)) { turn(x > 0 ? -SNAP : SNAP); uiSound("toggle", { gain: 0.6 }); h.turned = true; }
        else if (Math.abs(x) < 0.3) h.turned = false;
      }

      // teleport aim while the stick is pushed forward
      if (y < -0.6 && !drawn && st && frame && ref) {
        const pose = frame.getPose(st.inputSource.targetRaySpace, ref);
        if (!pose) continue;
        h.aiming = true;
        o.updateMatrixWorld();
        ray.m.fromArray(pose.transform.matrix).premultiply(o.matrixWorld);
        ray.p.setFromMatrixPosition(ray.m);
        h.hit = aim();
        drawn = true;
      } else if (h.aiming && y > -0.3) {
        // released: go
        h.aiming = false;
        if (h.hit) { landAt(h.hit); uiSound("whoosh", { gain: 0.5, rate: 1.3 }); }
        h.hit = null;
      }
    }
    if (!drawn) arc.line.visible = arc.ring.visible = false;
  });

  return (
    <>
      <XROrigin ref={origin} position={VR_START.toArray()} />
      <primitive object={arc.line} />
      <primitive object={arc.ring} />
    </>
  );
}

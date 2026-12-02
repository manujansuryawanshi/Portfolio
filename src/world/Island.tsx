"use client";
// Loads island.glb, registers landmarks and props, handles pointer interaction
// and runs the always-on "live world" motion.
import { useGLTF, Html } from "@react-three/drei";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { getProject } from "@/data/projects";
import { island, useIsland } from "@/state/store";
import { Tooltip } from "@/ui/screens";
import { registry, landmarkOf, reactorOf, fromBlender, landmarkAnchor } from "./registry";
import { trigger, updateReactions } from "./reactions";
import { atmos } from "./Atmosphere";

export const ISLAND_URL = "/models/island.glb";
useGLTF.preload(ISLAND_URL, "/draco/");

const OPENABLE = (slug: string) => slug === "profile" || !!getProject(slug);
const HOVERABLE = (slug: string) => OPENABLE(slug) || slug === "boat";

export default function Island() {
  const { scene } = useGLTF(ISLAND_URL, "/draco/");
  const hovered = useIsland((s) => s.hovered);
  const phase = useIsland((s) => s.phase);
  const speed = useRef({ car: 1, dancers: 1 });
  const carT = useRef(0);

  // one-time setup of the loaded scene
  useMemo(() => {
    if (scene.userData.__setup) return;
    scene.userData.__setup = true;
    registry.landmarks.clear(); registry.emissive.clear(); registry.named.clear();
    scene.traverse((o) => {
      registry.named.set(o.name, o);
      if (o.userData?.interactive && o.userData?.project) registry.landmarks.set(o.userData.project as string, o);
      const m = o as THREE.Mesh;
      if (m.isMesh) {
        m.castShadow = true;
        m.receiveShadow = true;
        const mats = Array.isArray(m.material) ? m.material : [m.material];
        for (const mat of mats as THREE.MeshStandardMaterial[]) {
          if (mat.name?.startsWith("EMIT")) {
            const list = registry.emissive.get(mat.name) ?? [];
            if (!list.includes(mat)) list.push(mat);
            registry.emissive.set(mat.name, list);
          }
          if (mat.map) mat.map.anisotropy = 4;
        }
      }
    });
    const tt = registry.landmarks.get("tiny-tracks");
    const raw = tt?.userData?.track_path as number[][] | undefined;
    registry.trackPath = raw ? raw.map(fromBlender) : [];
    registry.ready = true;
  }, [scene]);

  useEffect(() => () => { document.body.style.cursor = ""; }, []);

  const interactive = phase === "hub" || phase === "focus";

  const onMove = (e: ThreeEvent<PointerEvent>) => {
    if (!interactive || e.pointerType !== "mouse") return;
    e.stopPropagation();
    const lm = landmarkOf(e.object);
    const slug = lm && HOVERABLE(lm.userData.project) ? (lm.userData.project as string) : null;
    const prop = reactorOf(e.object);
    document.body.style.cursor = slug || prop ? "pointer" : "";
    if (island.get().hovered !== slug) island.set({ hovered: slug });
  };
  const onOut = () => { document.body.style.cursor = ""; if (island.get().hovered) island.set({ hovered: null }); };
  // touch: remember where a press started; a short, still press is a tap
  const press = useRef<{ x: number; y: number; t: number } | null>(null);
  const lastTap = useRef(0);
  const onDown = (e: ThreeEvent<PointerEvent>) => {
    if (e.pointerType !== "mouse") press.current = { x: e.clientX, y: e.clientY, t: e.nativeEvent.timeStamp };
  };
  const onUp = (e: ThreeEvent<PointerEvent>) => {
    if (e.pointerType === "mouse") return;
    const p = press.current; press.current = null;
    if (island.get().hovered) island.set({ hovered: null });
    if (!p || Math.hypot(e.clientX - p.x, e.clientY - p.y) > 12 || e.nativeEvent.timeStamp - p.t > 450) return;
    lastTap.current = e.nativeEvent.timeStamp;
    activate(e);
  };
  const onClick = (e: ThreeEvent<MouseEvent>) => {
    if (e.nativeEvent.timeStamp - lastTap.current < 700) return; // already handled as a touch tap
    if (e.delta > 6) return; // ignore drags
    activate(e);
  };
  const activate = (e: ThreeEvent<MouseEvent | PointerEvent>) => {
    if (!interactive) return;
    e.stopPropagation();
    const now = performance.now() / 1000;
    const prop = reactorOf(e.object);
    if (prop) {
      if (prop.name === "tt_car") speed.current.car = 4;
      else if (prop.name === "ws_dancers") speed.current.dancers = 5;
      else trigger(prop, prop.userData.react as string, now);
    }
    const lm = landmarkOf(e.object);
    const slug = lm?.userData.project as string | undefined;
    if (lm && !prop) trigger(lm, (lm.userData.react as string) ?? "squash", now);
    if (slug && OPENABLE(slug)) {
      setTimeout(() => {
        if (slug === "profile") island.set({ overlay: "profile", focus: "profile", phase: "focus" });
        else island.open(slug);
      }, 220);
    }
  };

  const onDouble = (e: ThreeEvent<MouseEvent>) => {
    if (!interactive) return;
    const lm = landmarkOf(e.object);
    if (lm?.userData.project === "boat" && !island.get().compact) { e.stopPropagation(); island.set({ phase: "drive", focus: null, overlay: null, hovered: null }); }
  };

  // live world
  const tmp = useMemo(() => ({ a: new THREE.Vector3(), b: new THREE.Vector3() }), []);
  useFrame((state, dt) => {
    const t = state.clock.elapsedTime;
    const now = performance.now() / 1000;
    const rm = island.get().reducedMotion ? 0.15 : 1;
    const N = registry.named;
    // gulls circle
    for (let i = 0; i < 4; i++) {
      const g = N.get(`gull_${i}`); if (!g) continue;
      const b = (g.userData.__home ??= g.position.clone()) as THREE.Vector3;
      const a = t * 0.25 * rm + i * 1.7;
      g.position.set(b.x + Math.cos(a) * 6, b.y + Math.sin(t * 1.3 + i) * 0.4, b.z + Math.sin(a) * 6);
      g.rotation.y = -a;
      const wl = N.get(`gull_wing_l_${i}`), wr = N.get(`gull_wing_r_${i}`);
      const flap = Math.sin(t * 9 + i) * 0.35 * rm;
      if (wl) wl.rotation.z = flap; if (wr) wr.rotation.z = -flap;
    }
    // boat bob (position is driven by the camera director during the intro)
    const boat = N.get("boat");
    if (boat) {
      const by = (boat.userData.__by ??= boat.position.y) as number;
      boat.position.y = by + Math.sin(t * 1.2) * 0.12 * rm;
      boat.rotation.z = Math.sin(t * 0.9) * 0.03 * rm;
    }
    // dancers circle the fire
    const d = N.get("ws_dancers");
    if (d) { speed.current.dancers += (1 - speed.current.dancers) * dt * 0.6; d.rotation.y += dt * 0.5 * speed.current.dancers * rm; }
    // toy car follows the track
    const car = N.get("tt_car"); const path = registry.trackPath;
    if (car && path.length > 2) {
      speed.current.car += (1 - speed.current.car) * dt * 0.5;
      carT.current = (carT.current + dt * 0.06 * speed.current.car * rm) % 1;
      const f = carT.current * path.length; const i0 = Math.floor(f) % path.length; const i1 = (i0 + 1) % path.length; const i2 = (i0 + 2) % path.length;
      tmp.a.lerpVectors(path[i0], path[i1], f - Math.floor(f)); tmp.a.y += 0.1;
      const parent = car.parent!; parent.updateWorldMatrix(true, false);
      car.position.copy(parent.worldToLocal(tmp.a.clone()));
      tmp.b.copy(path[i2]); car.lookAt(tmp.b); car.rotateY(-Math.PI / 2);
    }
    // smoke puffs rise and loop
    for (let k = 0; k < 3; k++) {
      const s = N.get(`smoke_${k}`); if (!s) continue;
      const h = (s.userData.__home ??= s.position.clone()) as THREE.Vector3;
      const p = ((t * 0.25 * rm + k / 3) % 1);
      s.position.set(h.x + p * 0.8, h.y + p * 2.2, h.z); s.scale.setScalar(0.6 + p * 0.9);
    }
    // floating bits
    const nova = N.get("se_nova"); if (nova) { nova.rotation.y += dt * 1.2 * rm; }
    const scr = N.get("dome_screens"); if (scr) { scr.rotation.y += dt * 0.25 * rm; }
    const flag = N.get("boat_flag"); if (flag) flag.rotation.y = Math.sin(t * 3) * 0.25 * rm;
    // emissive life: fire flicker, serpent and jars breathe, lighthouse lamp pulse
    const pulse = (name: string, base: number, amp: number, f: number) => {
      for (const m of registry.emissive.get(name) ?? []) {
        if (m.userData.__ei === undefined) m.userData.__ei = m.emissiveIntensity || base;
        m.emissiveIntensity = (m.userData.__ei as number) * atmos.emissive * (1 + amp * Math.sin(t * f) * rm);
      }
    };
    pulse("EMIT_fire", 10, 0.25, 13); pulse("EMIT_cyan", 6, 0.3, 1.6); pulse("EMIT_jar", 4, 0.35, 2.1); pulse("EMIT_warm", 5, 0.08, 1.3);
    pulse("EMIT_purple", 6, 0.15, 0.9); pulse("EMIT_engine", 10, 0.2, 7); pulse("EMIT_rune", 4, 0.4, 1.1);
    updateReactions(now);
  });

  // hover tooltip
  const anchor = hovered && interactive ? landmarkAnchor(hovered) : null;

  return (
    <group>
      <primitive object={scene} onPointerMove={onMove} onPointerOut={onOut} onPointerDown={onDown} onPointerUp={onUp} onClick={onClick} onDoubleClick={onDouble} />
      {anchor && island.get().focus !== hovered && (
        <Html position={[anchor.top.x, anchor.top.y + 1.5, anchor.top.z]} zIndexRange={[30, 10]} style={{ pointerEvents: "none" }}>
          <Tooltip slug={hovered!} />
        </Html>
      )}
    </group>
  );
}

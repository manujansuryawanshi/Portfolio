"use client";
// Easter egg: fly with the hammer (store phase "fly", started by island.tryLiftHammer() once every
// project has been seen). The hammer rises off its stand, grows so it reads in the big world, and
// flies head first: W / S forward and back, A / D turn, Q up, E down, Shift for speed. Esc flies it
// home and sets it back on the stand. CameraDirector chases it from behind.
import { useFrame } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import * as THREE from "three";
import { island } from "@/state/store";
import { registry } from "./registry";
import { uiSound, hammerWind } from "./audio";

const WORLD_R = 175;
const MAX = 20, BOOST = 2, ACCEL = 14, DRAG = 1.6, TURN = 1.6, CLIMB = 9;
const FLY_SCALE = 2.5;          // about 1 m long in flight: held out at arm's length in front of you
const LIFT_SECONDS = 1.4;

type Home = { pos: THREE.Vector3; quat: THREE.Quaternion; scale: THREE.Vector3 };
// read by CameraDirector: heading, speed, and nose-up/down while climbing or diving
export const hammerState = { yaw: 0, speed: 0, pitch: 0, active: false }; // active: lifting, flying or landing

export default function HammerFlight() {
  const keys = useRef<Record<string, boolean>>({});
  const mode = useRef<"idle" | "lift" | "fly" | "land">("idle");
  const t0 = useRef(0);
  const from = useRef({ pos: new THREE.Vector3(), quat: new THREE.Quaternion(), scale: new THREE.Vector3() });
  const tmp = useRef({ q: new THREE.Quaternion(), e: new THREE.Euler(0, 0, 0, "YXZ"), v: new THREE.Vector3() });
  const lastHud = useRef(0);

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (island.get().phase !== "fly") return;
      const k = e.key.toLowerCase();
      if (k === "escape") { e.stopImmediatePropagation(); if (mode.current === "fly" || mode.current === "lift") mode.current = "land"; t0.current = -1; return; }
      if (["w", "a", "s", "d", "q", "e", "shift", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(k)) { keys.current[k] = true; e.preventDefault(); }
    };
    const up = (e: KeyboardEvent) => { keys.current[e.key.toLowerCase()] = false; };
    const blur = () => { keys.current = {}; };
    window.addEventListener("keydown", down, { capture: true });
    window.addEventListener("keyup", up);
    window.addEventListener("blur", blur);
    return () => { window.removeEventListener("keydown", down, { capture: true }); window.removeEventListener("keyup", up); window.removeEventListener("blur", blur); };
  }, []);

  useFrame((state, dtRaw) => {
    const h = registry.named.get("prop_mjolnir");
    if (!h) return;
    const st = island.get();
    const now = state.clock.elapsedTime;
    const dt = Math.min(dtRaw, 0.05);
    const home = (h.userData.__flyHome ??= { pos: h.position.clone(), quat: h.quaternion.clone(), scale: h.scale.clone() }) as Home;
    const T = tmp.current;

    if (st.phase === "fly" && mode.current === "idle") {
      mode.current = "lift"; t0.current = now; hammerState.speed = 0;
      uiSound("hammer-lift");
      // start facing the way the camera looks, so W flies "into the screen"
      const cam = state.camera.getWorldDirection(T.v);
      hammerState.yaw = Math.atan2(-cam.x, -cam.z);
    }
    if (st.phase !== "fly" && mode.current !== "idle" && mode.current !== "land") { mode.current = "land"; t0.current = -1; }
    hammerState.active = mode.current !== "idle";
    if (mode.current === "idle") return;

    // flying pose: the model stands head down with the handle up (+Y). Tipped forward by a quarter turn
    // the head leads and the handle points back at you, as if you hold it out in front and it pulls you.
    // It noses up when climbing, down when diving, and banks into turns.
    const steer = (keys.current.a || keys.current.arrowleft ? 1 : 0) - (keys.current.d || keys.current.arrowright ? 1 : 0);
    const pose = (bank: number) => {
      T.e.set(Math.PI / 2 + 0.08 + hammerState.pitch * 0.35, hammerState.yaw, bank);
      return T.q.setFromEuler(T.e);
    };

    if (mode.current === "lift") {
      const p = Math.min(1, (now - t0.current) / LIFT_SECONDS);
      const e = 1 - Math.pow(1 - p, 3);
      h.position.set(home.pos.x, home.pos.y + e * 6, home.pos.z);
      h.quaternion.copy(home.quat).slerp(pose(0), e);
      h.scale.copy(home.scale).multiplyScalar(1 + (FLY_SCALE - 1) * e);
      if (p >= 1) mode.current = "fly";
      return;
    }

    if (mode.current === "land") {
      if (t0.current < 0) { t0.current = now; from.current.pos.copy(h.position); from.current.quat.copy(h.quaternion); from.current.scale.copy(h.scale); uiSound("whoosh", { rate: 0.8 }); }
      hammerWind(0);
      const p = Math.min(1, (now - t0.current) / 1.8);
      const e = p * p * (3 - 2 * p);
      h.position.lerpVectors(from.current.pos, home.pos, e);
      h.position.y += Math.sin(Math.PI * e) * 6; // arc home
      h.quaternion.copy(from.current.quat).slerp(home.quat, e);
      h.scale.lerpVectors(from.current.scale, home.scale, e);
      const cam = state.camera as THREE.PerspectiveCamera;
      const vr = st.vrSim || state.gl.xr.isPresenting;
      if (!vr) { cam.fov = THREE.MathUtils.lerp(cam.fov, 32, e); cam.updateProjectionMatrix(); }
      if (p >= 1) {
        uiSound("hammer-land");
        if (!vr) { cam.fov = 32; cam.updateProjectionMatrix(); }
        h.position.copy(home.pos); h.quaternion.copy(home.quat); h.scale.copy(home.scale);
        mode.current = "idle"; hammerState.speed = 0; keys.current = {};
        if (island.get().phase === "fly") island.set({ phase: "hub", boatSpeed: 0 });
      }
      return;
    }

    // free flight
    const K = keys.current;
    const thr = (K.w || K.arrowup ? 1 : 0) - (K.s || K.arrowdown ? 1 : 0);
    const climb = (K.q ? 1 : 0) - (K.e ? 1 : 0);
    hammerState.pitch = THREE.MathUtils.lerp(hammerState.pitch, climb, 1 - Math.exp(-dt * 4));
    const top = MAX * (K.shift ? BOOST : 1);
    hammerState.speed += thr * ACCEL * (K.shift ? BOOST : 1) * dt;
    hammerState.speed -= hammerState.speed * DRAG * dt * (thr === 0 ? 1.5 : 0.3);
    hammerState.speed = THREE.MathUtils.clamp(hammerState.speed, -top * 0.4, top);
    hammerState.yaw += steer * TURN * dt;
    const yaw = hammerState.yaw;
    let x = h.position.x - Math.sin(yaw) * hammerState.speed * dt;
    let z = h.position.z - Math.cos(yaw) * hammerState.speed * dt;
    let y = h.position.y + climb * CLIMB * dt;
    // stay above the island (its terraces reach about 12 m) and the sea, and inside the world
    const r = Math.hypot(x, z);
    const floor = r < 42 ? 15 : 3;
    y = THREE.MathUtils.clamp(y, floor, 70);
    if (r > WORLD_R) { x *= WORLD_R / r; z *= WORLD_R / r; hammerState.speed *= 0.5; }
    h.position.set(x, y + Math.sin(now * 2.2) * 0.08, z);
    const bank = THREE.MathUtils.lerp((h.userData.__bank as number) ?? 0, steer * 0.5 * Math.min(1, Math.abs(hammerState.speed) / 6), 1 - Math.exp(-dt * 5));
    h.userData.__bank = bank;
    h.quaternion.copy(pose(bank));

    if (!st.vrSim && !state.gl.xr.isPresenting) {
      const cam = state.camera as THREE.PerspectiveCamera;
      const wantFov = 62 + Math.min(1, Math.abs(hammerState.speed) / (MAX * BOOST)) * 18;
      cam.fov = THREE.MathUtils.lerp(cam.fov, wantFov, 1 - Math.exp(-dt * 3)); cam.updateProjectionMatrix();
    }

    // wind rises with speed and with climbing or diving
    hammerWind(Math.min(1, 0.15 + Math.abs(hammerState.speed) / (MAX * BOOST) + Math.abs(hammerState.pitch) * 0.2));

    if (now - lastHud.current > 0.1) { lastHud.current = now; island.set({ boatSpeed: hammerState.speed * 3.6 }); } // km/h for the HUD
  });
  return null;
}

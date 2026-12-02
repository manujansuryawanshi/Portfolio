"use client";
// Sail the boat: double-click it to take the helm, W A S D (or arrow keys) to sail,
// Esc to put it back at the dock. Simple arcade boat physics with shore collision.
import { useFrame } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import * as THREE from "three";
import { island } from "@/state/store";
import { registry } from "./registry";

// island shoreline approximated by circles (three.js x/z), plus things the hull must not cross
const ISLAND = { x: 0, z: 1, r: 37.5 };
const OBSTACLES = [
  { x: -38, z: -5, r: 6.5 },   // lighthouse rocks
  { x: -26, z: 22, r: 7 },     // sunken ruins
  { x: 4, z: 34, r: 2.2 }, { x: 4, z: 38.5, r: 2.2 }, { x: 4, z: 43, r: 2.4 }, // dock
];
const WORLD_R = 175;
const MAX_FWD = 14, MAX_REV = -5, ACCEL = 7, DRAG = 0.9, TURN = 1.25;

export const boatControls = {
  reset() {
    const b = registry.named.get("boat"); if (!b) return;
    const home = b.userData.__home as { pos: THREE.Vector3; rotY: number } | undefined;
    if (home) { b.position.x = home.pos.x; b.position.z = home.pos.z; b.rotation.y = home.rotY; }
    b.rotation.x = 0;
  },
};

export default function BoatDriver() {
  const keys = useRef<Record<string, boolean>>({});
  const speed = useRef(0);
  const lastHud = useRef(0);

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (island.get().phase !== "drive") return;
      const k = e.key.toLowerCase();
      if (k === "escape") {
        e.stopImmediatePropagation();
        speed.current = 0; boatControls.reset();
        island.set({ phase: "hub", boatSpeed: 0 });
        return;
      }
      if (["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(k)) { keys.current[k] = true; e.preventDefault(); }
    };
    const up = (e: KeyboardEvent) => { keys.current[e.key.toLowerCase()] = false; };
    const blur = () => { keys.current = {}; };
    window.addEventListener("keydown", down, { capture: true });
    window.addEventListener("keyup", up);
    window.addEventListener("blur", blur);
    return () => { window.removeEventListener("keydown", down, { capture: true }); window.removeEventListener("keyup", up); window.removeEventListener("blur", blur); };
  }, []);

  useFrame((state, dtRaw) => {
    const boat = registry.named.get("boat");
    if (!boat) return;
    const st = island.get();
    // remember the dock spot once the arrival intro has parked the boat
    if (!boat.userData.__home && (st.phase === "hub" || st.phase === "focus" || st.phase === "drive"))
      boat.userData.__home = { pos: boat.position.clone(), rotY: boat.rotation.y };
    // fixed sub-steps keep the boat speed right even at low frame rates
    const total = Math.min(dtRaw, 0.25);
    const steps = Math.max(1, Math.ceil(total / 0.033));
    const dt = total / steps;
    const K = keys.current;
    const driving = st.phase === "drive";
    const throttle = driving ? (K.w || K.arrowup ? 1 : 0) - (K.s || K.arrowdown ? 1 : 0) : 0;
    const steer = driving ? (K.a || K.arrowleft ? 1 : 0) - (K.d || K.arrowright ? 1 : 0) : 0;
    if (!driving && Math.abs(speed.current) < 0.01) return;

    for (let i = 0; i < steps; i++) {
    // throttle + water drag
    speed.current += throttle * ACCEL * dt;
    speed.current -= speed.current * DRAG * dt * (throttle === 0 ? 1.4 : 0.35);
    if (K[" "]) speed.current *= 1 - 3 * dt; // space = brake
    speed.current = THREE.MathUtils.clamp(speed.current, MAX_REV, MAX_FWD);

    // steering works better with speed, reverses when backing up
    const sf = THREE.MathUtils.clamp(Math.abs(speed.current) / 4, 0.6, 1) * Math.sign(speed.current || 1);
    boat.rotation.y += steer * TURN * sf * dt;

    // bow points along local -Z in three.js
    const h = boat.rotation.y;
    const nx = boat.position.x - Math.sin(h) * speed.current * dt;
    const nz = boat.position.z - Math.cos(h) * speed.current * dt;
    let px = nx, pz = nz;
    const push = (cx: number, cz: number, r: number) => {
      const dx = px - cx, dz = pz - cz, d = Math.hypot(dx, dz);
      if (d < r) { px = cx + (dx / (d || 1)) * r; pz = cz + (dz / (d || 1)) * r; speed.current *= 0.92; }
    };
    push(ISLAND.x, ISLAND.z, ISLAND.r);
    for (const o of OBSTACLES) push(o.x, o.z, o.r);
    const dw = Math.hypot(px, pz); if (dw > WORLD_R) { px *= WORLD_R / dw; pz *= WORLD_R / dw; speed.current *= 0.5; }
    boat.position.x = px; boat.position.z = pz;
    // pitch the bow up a little with speed, lean into turns (the live loop adds the bob)
    boat.rotation.x = THREE.MathUtils.lerp(boat.rotation.x, -speed.current * 0.006, 1 - Math.exp(-dt * 4));
    }

    if (state.clock.elapsedTime - lastHud.current > 0.1) {
      lastHud.current = state.clock.elapsedTime;
      island.set({ boatSpeed: speed.current * 0.9 }); // arbitrary scale to "knots"
    }
  });
  return null;
}

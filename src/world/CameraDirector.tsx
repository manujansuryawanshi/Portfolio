"use client";
// Owns the camera: boat-arrival intro, hub orbit, and flights to landmarks.
import { OrbitControls } from "@react-three/drei";
import { MOUSE, TOUCH } from "three";
import { useFrame, useThree } from "@react-three/fiber";
import { useRef } from "react";
import * as THREE from "three";
import type { OrbitControls as OrbitImpl } from "three-stdlib";
import { island, useIsland } from "@/state/store";
import { registry, landmarkAnchor } from "./registry";
import { hammerState } from "./HammerFlight";

// framed so the dock and boat sit above the bottom tab bar
export const HUB = { pos: new THREE.Vector3(60, 76, 112), target: new THREE.Vector3(2, 0, 19) };
const INTRO_SECONDS = 7;
const BOAT_FROM_Z = 150;
const PAN_LIMIT = 45; // how far the look-at point may wander from the island centre
const panOff = new THREE.Vector3();

export default function CameraDirector() {
  const controls = useRef<OrbitImpl>(null);
  const { camera, gl } = useThree();
  const phase = useIsland((s) => s.phase);
  const t0 = useRef<number | null>(null);
  const driving = useRef(false);
  const goal = useRef({ pos: HUB.pos.clone(), target: HUB.target.clone() });
  // the hub view the visitor last chose by orbiting (starts at the preset)
  const hubGoal = useRef({ pos: HUB.pos.clone(), target: HUB.target.clone(), user: false });
  const v = useRef({ a: new THREE.Vector3(), b: new THREE.Vector3(), up: new THREE.Vector3(0, 1, 0) });

  useFrame((state, dt) => {
    if (process.env.NODE_ENV !== "production") (window as unknown as { __isl: unknown }).__isl = { camera, registry, island };
    if (gl.xr.isPresenting) return;
    const s = island.get();
    const ctl = controls.current;
    const boat = registry.named.get("boat");
    const k = s.reducedMotion ? 1 : 1 - Math.exp(-dt * 2.2);

    if (s.phase === "intro" || s.phase === "welcome") {
      if (!boat) return;
      const home = (boat.userData.__dockZ ??= boat.position.z) as number;
      if (t0.current === null) t0.current = state.clock.elapsedTime;
      const p = s.phase === "welcome" || s.reducedMotion ? 1 : Math.min(1, (state.clock.elapsedTime - t0.current) / INTRO_SECONDS);
      const e = 1 - Math.pow(1 - p, 3);
      boat.position.z = THREE.MathUtils.lerp(BOAT_FROM_Z, home, e);
      // Camera starts low and close behind the boat, then swings round to its side and rises as the island
      // comes up, so the boat stays the subject of the shot and the swing gives parallax against the water.
      // It looks a little ahead of the boat at first, and further ahead (at the island) as it nears the dock.
      // the boat eases in fast (e); the camera move follows a slower smoothstep so the close shot lasts
      const c = p * p * (3 - 2 * p);
      const ang = THREE.MathUtils.lerp(0.35, 1.05, c);
      const dist = THREE.MathUtils.lerp(12, 26, c);
      const hgt = THREE.MathUtils.lerp(3.4, 11, c);
      v.current.a.set(boat.position.x + Math.sin(ang) * dist, boat.position.y + hgt, boat.position.z + Math.cos(ang) * dist);
      v.current.b.set(boat.position.x, boat.position.y + THREE.MathUtils.lerp(2, 4, c), boat.position.z - THREE.MathUtils.lerp(4, 14, c));
      if (p === 1 && s.phase === "intro") island.set({ phase: "welcome" });
      const snap = s.phase === "intro" && p < 0.02;
      camera.position.lerp(v.current.a, snap ? 1 : 1 - Math.exp(-dt * 3));
      // no ctl.update() here: the orbit limits (min/max polar angle) would lift the camera off the water
      if (ctl) { ctl.target.lerp(v.current.b, snap ? 1 : 1 - Math.exp(-dt * 3)); ctl.enabled = false; camera.lookAt(ctl.target); }
      else camera.lookAt(v.current.b);
      return;
    }

    // flying the hammer: you hold it out in front of you. The camera sits just behind the end of the
    // handle, a little to the left of it (the hammer is in your right hand), and looks far ahead along the flight line, so the
    // hammer pulls you through the world. It tilts with climbs and dives.
    const hammer = registry.named.get("prop_mjolnir");
    if (s.phase === "fly" && hammer) {
      const h = hammerState.yaw, fx = -Math.sin(h), fz = -Math.cos(h); // forward
      const rx = Math.cos(h), rz = -Math.sin(h);                        // right
      // the hammer is held in the right hand: it sits low and to the right of your view
      const back = 1.75 * hammer.scale.x / 2.5, lift = hammerState.pitch * 0.5;
      v.current.a.set(hammer.position.x - fx * back - rx * 0.5, hammer.position.y + 0.75 - lift, hammer.position.z - fz * back - rz * 0.5);
      v.current.b.set(hammer.position.x + fx * 30, hammer.position.y + 1 + hammerState.pitch * 8, hammer.position.z + fz * 30);
      const kk = 1 - Math.exp(-dt * 9);
      camera.position.lerp(v.current.a, kk);
      // no ctl.update(): the orbit limits would pull the camera away from the hammer
      if (ctl) { ctl.target.lerp(v.current.b, kk); ctl.enabled = false; camera.lookAt(ctl.target); }
      return;
    }

    // sailing: third-person chase camera behind the boat
    if (s.phase === "drive" && boat) {
      const h = boat.rotation.y;
      v.current.a.set(boat.position.x + Math.sin(h) * 17, boat.position.y + 7.5, boat.position.z + Math.cos(h) * 17);
      v.current.b.set(boat.position.x - Math.sin(h) * 8, boat.position.y + 2.5, boat.position.z - Math.cos(h) * 8);
      const kk = 1 - Math.exp(-dt * 3.5);
      camera.position.lerp(v.current.a, kk);
      if (ctl) { ctl.target.lerp(v.current.b, kk); ctl.enabled = false; ctl.update(); }
      return;
    }

    // hub / focus goals
    if (s.phase === "focus" && s.focus) {
      const a = landmarkAnchor(s.focus);
      if (a) {
        const dirH = v.current.a.copy(HUB.pos).sub(HUB.target).setY(0).normalize();
        const dist = THREE.MathUtils.clamp(a.radius * 4.5, 40, 64);
        goal.current.pos.copy(a.center).addScaledVector(dirH, dist).add(new THREE.Vector3(0, dist * 0.55, 0));
        const right = v.current.b.copy(dirH).negate().cross(v.current.up).normalize();
        goal.current.target.copy(a.center);
        if (s.compact) goal.current.target.y -= dist * 0.28;      // landmark sits above the bottom sheet
        else goal.current.target.addScaledVector(right, dist * 0.26); // landmark sits left of the glass pane
      }
    } else {
      goal.current.pos.copy(hubGoal.current.pos);
      goal.current.target.copy(hubGoal.current.target);
      if (s.compact && !hubGoal.current.user) goal.current.pos.sub(HUB.target).multiplyScalar(1.3).add(HUB.target); // stays under maxDistance or controls never unlock
    }
    const settling = camera.position.distanceTo(goal.current.pos) > 1.2;
    if (ctl) {
      if (settling && !driving.current) {
        camera.position.lerp(goal.current.pos, k);
        ctl.target.lerp(goal.current.target, k);
      }
      ctl.enabled = s.phase === "hub" && (!settling || driving.current);
      ctl.update();
    }
  });

  // once the visitor orbits in the hub, stop pulling the camera back to the preset
  return (
    <OrbitControls
      ref={controls}
      makeDefault
      enablePan
      screenSpacePanning={false}
      panSpeed={0.9}
      mouseButtons={{ LEFT: MOUSE.ROTATE, MIDDLE: MOUSE.DOLLY, RIGHT: MOUSE.PAN }}
      touches={{ ONE: TOUCH.ROTATE, TWO: TOUCH.DOLLY_PAN }}
      onChange={() => {
        // keep panning on the island: push camera and target back together past the limit
        const c = controls.current; if (!c || !driving.current) return; // only clamp the visitor's own moves
        const off = panOff.copy(c.target).sub(HUB.target).setY(0);
        const len = off.length();
        if (len > PAN_LIMIT) {
          off.multiplyScalar(1 - PAN_LIMIT / len);
          c.target.sub(off); camera.position.sub(off);
        }
        c.target.y = THREE.MathUtils.clamp(c.target.y, -2, 12);
      }}
      enableDamping
      dampingFactor={0.08}
      minDistance={30}
      maxDistance={190}
      minPolarAngle={0.35}
      maxPolarAngle={1.22}
      onStart={() => { if (controls.current && island.get().phase === "hub") driving.current = true; }}
      onEnd={() => {
        const c = controls.current; if (!c || !driving.current) return;
        hubGoal.current.pos.copy(camera.position); hubGoal.current.target.copy(c.target); hubGoal.current.user = true;
        driving.current = false;
      }}
      enabled={phase === "hub"}
    />
  );
}

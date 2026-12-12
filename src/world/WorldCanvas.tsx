"use client";
// The 3D canvas: lights, atmosphere, water, island, camera, post effects and WebXR.
// Graphics quality, depth of field and glow follow the visitor's settings.
import { Canvas, events, type RootState } from "@react-three/fiber";
import { useProgress } from "@react-three/drei";
import { EffectComposer, Bloom, TiltShift2, Vignette } from "@react-three/postprocessing";
import { XR, useXR, type createXRStore } from "@react-three/xr";
import { Suspense, useEffect, useRef } from "react";
import * as THREE from "three";
import { island, useIsland, resolveTimeOfDay } from "@/state/store";
import Island from "./Island";
import Water from "./Water";
import CameraDirector from "./CameraDirector";
import WorldPane from "./WorldPane";
import VRUI from "./vr/VRUI";
import VRLocomotion from "./vr/VRLocomotion";
import Atmosphere from "./Atmosphere";
import BoatDriver from "./BoatDriver";
import HammerFlight from "./HammerFlight";
import { Kuwahara, InkPaper, Sketch } from "./paint/effects";

const QUALITY = {
  low: { dpr: [1, 1] as [number, number], shadows: false, shadowMap: 1024, post: false, water: 70 },
  medium: { dpr: [1, 1.35] as [number, number], shadows: true, shadowMap: 1024, post: true, water: 110 },
  high: { dpr: [1, 1.75] as [number, number], shadows: true, shadowMap: 2048, post: true, water: 140 },
};

function LoadWatcher() {
  const { progress, active } = useProgress();
  useEffect(() => {
    island.set({ progress: progress / 100 });
    if (!active && progress >= 100 && island.get().phase === "loading") island.set({ phase: "intro" });
  }, [progress, active]);
  return null;
}

function Post() {
  const inXR = useXR((s) => !!s.session); // post effects cost too much per eye on a headset
  const sim = useIsland((s) => s.vrSim);  // and the desktop VR preview should look like the headset
  const st = useIsland((s) => s.settings);
  const compact = useIsland((s) => s.compact);
  const reduced = useIsland((s) => s.reducedMotion);
  const q = QUALITY[st.quality];
  if (!q.post || inXR || sim) return null;
  const blur = 0.04 + st.dofStrength * 0.26;
  const night = resolveTimeOfDay(st.timeOfDay) === "night" ? 1 : 0;
  const painted = st.look === "painted";
  const inked = st.look !== "classic";
  const hi = st.quality === "high" && !compact;
  return (
    // key: the normal pass is created with the composer, so rebuild it when the look needs one
    <EffectComposer multisampling={0} enableNormalPass={inked && hi} key={`${inked && hi}`}>
      {st.bloom ? <Bloom mipmapBlur intensity={0.55 + night * 0.7} luminanceThreshold={0.9 - night * 0.3} luminanceSmoothing={0.1} /> : <></>}
      {painted ? <Kuwahara radius={hi ? 3 : 2} sharpness={0.6} /> : <></>}
      {painted
        ? <Sketch thickness={hi ? 1.4 : 1.1} hatch={night ? 0.45 : 1} paper={0.12} boil={reduced ? 0 : 1} />
        : inked ? <InkPaper inkStrength={0.95} paper={0.04} grade={0.6} thickness={hi ? 1.5 : 1.1} /> : <></>}
      {st.dof && !compact ? <TiltShift2 blur={blur} /> : <></>}
      <Vignette offset={0.35} darkness={0.35} />
    </EffectComposer>
  );
}

// Pointer rays come from the mouse, except in the desktop VR preview: there the mouse is locked
// for looking and every pointer event aims through the gaze dot in the centre of the screen.
const centreAware = (store: Parameters<typeof events>[0]) => ({
  ...events(store),
  compute(event: { offsetX: number; offsetY: number }, state: RootState) {
    if (island.get().vrSim) state.pointer.set(0, 0);
    else state.pointer.set((event.offsetX / state.size.width) * 2 - 1, -(event.offsetY / state.size.height) * 2 + 1);
    state.raycaster.setFromCamera(state.pointer, state.camera);
  },
});

export default function WorldCanvas({ xrStore }: { xrStore: ReturnType<typeof createXRStore> }) {
  const reduced = useIsland((s) => s.reducedMotion);
  const quality = useIsland((s) => s.settings.quality);
  const compact = useIsland((s) => s.compact);
  const sim = useIsland((s) => s.vrSim);
  const q = QUALITY[compact && quality === "high" ? "medium" : quality];
  const hemi = useRef<THREE.HemisphereLight>(null);
  const sun = useRef<THREE.DirectionalLight>(null);
  return (
    <Canvas
      events={centreAware}
      shadows={q.shadows}
      dpr={q.dpr}
      camera={{ fov: 32, near: 0.5, far: 900, position: [40, 10, 190] }}
      gl={{ antialias: true, powerPreference: "high-performance" }}
      onCreated={({ gl }) => { gl.toneMapping = THREE.AgXToneMapping; gl.toneMappingExposure = 1.15; }}
      style={{ position: "fixed", inset: 0, touchAction: "none" }}
      aria-hidden
    >
      <XR store={xrStore}>
        <color attach="background" args={["#a8dfe4"]} />
        <fog attach="fog" args={["#a8dfe4", 150, 420]} />
        <hemisphereLight ref={hemi} args={["#cdeeff", "#d9b48a", 0.95]} />
        <directionalLight
          ref={sun} key={q.shadowMap}
          position={[70, 95, 45]} intensity={3.1} color="#ffe2bd" castShadow={q.shadows}
          shadow-mapSize={[q.shadowMap, q.shadowMap]} shadow-bias={-0.0004} shadow-normalBias={0.04}
          shadow-camera-left={-70} shadow-camera-right={70} shadow-camera-top={70} shadow-camera-bottom={-70} shadow-camera-far={300}
        />
        <Atmosphere hemi={hemi} sun={sun} />
        <Water calm={reduced} segments={q.water} key={q.water} />
        <Suspense fallback={null}>
          <Island />
          <WorldPane />
          <VRUI />
        </Suspense>
        <LoadWatcher />
        {!sim && <CameraDirector />}
        <BoatDriver />
        <HammerFlight />
        {/* VR visitors start on the plaza; thumbstick teleport + snap turn */}
        <VRLocomotion />
        <Post />
      </XR>
    </Canvas>
  );
}

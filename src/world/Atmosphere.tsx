"use client";
// Time of day: blends sky, fog, sun or moon, water colours, glow and stars.
// "Live" follows the clock in Pune (India Standard Time).
import { useFrame, useThree } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { island, resolveTimeOfDay } from "@/state/store";

type Preset = {
  sky: string; hemiSky: string; hemiGround: string; hemi: number;
  sun: string; sunI: number; sunPos: [number, number, number]; exposure: number;
  emissive: number; stars: number; water: [string, string, string];
};

export const PRESETS: Record<"day" | "sunset" | "night", Preset> = {
  day: { sky: "#a8dfe4", hemiSky: "#cdeeff", hemiGround: "#d9b48a", hemi: 0.95, sun: "#ffe2bd", sunI: 3.1, sunPos: [70, 95, 45], exposure: 1.15, emissive: 1, stars: 0, water: ["#5edbd6", "#2ec4c9", "#0f7394"] },
  sunset: { sky: "#f2b48a", hemiSky: "#ffcfa0", hemiGround: "#7a4c44", hemi: 0.7, sun: "#ff9a52", sunI: 2.6, sunPos: [120, 28, -30], exposure: 1.05, emissive: 1.8, stars: 0.15, water: ["#6fc2c4", "#3f8fa6", "#20476a"] },
  night: { sky: "#0b1832", hemiSky: "#3b5d9e", hemiGround: "#1c2433", hemi: 0.62, sun: "#a9c0ff", sunI: 1.05, sunPos: [-60, 85, -40], exposure: 1.0, emissive: 3.6, stars: 1, water: ["#16506a", "#0d3550", "#05182e"] },
};

/** values other world modules read every frame */
export const atmos = {
  emissive: 1,
  water: [new THREE.Color(PRESETS.day.water[0]), new THREE.Color(PRESETS.day.water[1]), new THREE.Color(PRESETS.day.water[2])],
  night: 0,
};

export default function Atmosphere({ hemi, sun }: { hemi: React.RefObject<THREE.HemisphereLight | null>; sun: React.RefObject<THREE.DirectionalLight | null> }) {
  const { scene, gl } = useThree();
  const stars = useRef<THREE.Points>(null);
  const tmp = useMemo(() => ({ c: new THREE.Color(), v: new THREE.Vector3() }), []);
  const starGeo = useMemo(() => {
    const g = new THREE.BufferGeometry(); const n = 1400; const p = new Float32Array(n * 3);
    let seed = 7; const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < n; i++) {
      const th = r() * Math.PI * 2; const ph = Math.acos(r() * 0.95); const R = 380;
      p.set([R * Math.sin(ph) * Math.cos(th), R * Math.cos(ph) + 20, R * Math.sin(ph) * Math.sin(th)], i * 3);
    }
    g.setAttribute("position", new THREE.BufferAttribute(p, 3)); return g;
  }, []);

  useFrame((_, dt) => {
    const st = island.get().settings;
    const tod = resolveTimeOfDay(st.timeOfDay);
    const P = PRESETS[tod];
    const k = island.get().reducedMotion ? 1 : 1 - Math.exp(-dt * 1.6);
    if (!(scene.background instanceof THREE.Color)) scene.background = new THREE.Color(P.sky);
    (scene.background as THREE.Color).lerp(tmp.c.set(P.sky), k);
    if (scene.fog) (scene.fog as THREE.Fog).color.copy(scene.background as THREE.Color);
    if (hemi.current) {
      hemi.current.color.lerp(tmp.c.set(P.hemiSky), k);
      hemi.current.groundColor.lerp(tmp.c.set(P.hemiGround), k);
      hemi.current.intensity += (P.hemi - hemi.current.intensity) * k;
    }
    if (sun.current) {
      sun.current.color.lerp(tmp.c.set(P.sun), k);
      sun.current.intensity += (P.sunI - sun.current.intensity) * k;
      sun.current.position.lerp(tmp.v.set(...P.sunPos), k);
    }
    gl.toneMappingExposure += (P.exposure - gl.toneMappingExposure) * k;
    atmos.emissive += (P.emissive - atmos.emissive) * k;
    atmos.night += ((tod === "night" ? 1 : 0) - atmos.night) * k;
    P.water.forEach((h, i) => atmos.water[i].lerp(tmp.c.set(h), k));
    if (stars.current) {
      const m = stars.current.material as THREE.PointsMaterial;
      m.opacity += (P.stars - m.opacity) * k;
      stars.current.visible = m.opacity > 0.02;
    }
  });

  return (
    <points ref={stars} geometry={starGeo}>
      <pointsMaterial size={1.6} sizeAttenuation color="#ffffff" transparent opacity={0} depthWrite={false} fog={false} />
    </points>
  );
}

"use client";
// Bobbing triangle markers above every openable landmark, so first-time visitors see what to click.
// Unvisited landmarks get a bright marker; visited ones a smaller, dimmer one. Tapping a marker opens it.
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { getProject } from "@/data/projects";
import { island, useIsland } from "@/state/store";
import { registry, landmarkAnchor } from "./registry";

type Spot = { slug: string; pos: THREE.Vector3; phase: number };

export default function Markers() {
  const phase = useIsland((s) => s.phase);
  const focus = useIsland((s) => s.focus);
  const visited = useIsland((s) => s.visited);
  const theme = useIsland((s) => s.settings.theme);
  const [spots, setSpots] = useState<Spot[]>([]);
  const groups = useRef<(THREE.Group | null)[]>([]);

  // one shared low-poly triangle (3-sided cone, tip down) and a glowing material in the theme colour
  const geo = useMemo(() => new THREE.ConeGeometry(1.5, 2.8, 3).rotateX(Math.PI), []);
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ color: "#a6e8cf", emissive: "#a6e8cf", emissiveIntensity: 0.9, toneMapped: false, transparent: true }), []);
  const dim = useMemo(() => mat.clone(), [mat]);
  useEffect(() => {
    const c = getComputedStyle(document.documentElement).getPropertyValue("--tint").trim() || "#a6e8cf";
    for (const m of [mat, dim]) { m.color.set(c); m.emissive.set(c); }
    dim.opacity = 0.45; dim.emissiveIntensity = 0.35;
  }, [theme, mat, dim]);

  // anchors are measured once, after the island has loaded
  useFrame(() => {
    if (spots.length || !registry.ready) return;
    const list: Spot[] = [];
    registry.landmarks.forEach((_, slug) => {
      if (slug !== "profile" && !getProject(slug)) return;
      const a = landmarkAnchor(slug);
      if (a) list.push({ slug, pos: a.top.clone().add(new THREE.Vector3(0, 4.5, 0)), phase: list.length * 0.9 });
    });
    setSpots(list);
  });

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const still = island.get().reducedMotion;
    spots.forEach((s, i) => {
      const g = groups.current[i]; if (!g) return;
      g.position.set(s.pos.x, s.pos.y + (still ? 0 : Math.sin(t * 2.2 + s.phase) * 0.9), s.pos.z);
      g.rotation.y = still ? 0 : t * 0.8 + s.phase;
    });
  });

  if (phase !== "hub" && phase !== "focus") return null;
  const open = (slug: string) => (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (slug === "profile") island.set({ overlay: "profile", focus: "profile", phase: "focus" });
    else island.open(slug);
  };
  return (
    <>
      {spots.map((s, i) => {
        const seen = visited.includes(s.slug);
        return (
          <group key={s.slug} ref={(g) => { groups.current[i] = g; }} visible={focus !== s.slug} scale={seen ? 0.7 : 1}>
            <mesh geometry={geo} material={seen ? dim : mat} onClick={open(s.slug)}
              onPointerOver={() => { document.body.style.cursor = "pointer"; }} onPointerOut={() => { document.body.style.cursor = ""; }} />
          </group>
        );
      })}
    </>
  );
}

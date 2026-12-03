"use client";
// Floating indicators above every openable landmark, so first-time visitors see what to click.
// The model is "indicator" from websiteassets.blend, exported alone to /models/indicator.glb.
// Unvisited landmarks get a bright one; visited ones a smaller, dimmer one. Tapping an indicator opens it.
import { useGLTF } from "@react-three/drei";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { getProject } from "@/data/projects";
import { island, useIsland } from "@/state/store";
import { registry, landmarkAnchor } from "./registry";

const INDICATOR_URL = "/models/indicator.glb";
useGLTF.preload(INDICATOR_URL, "/draco/");

type Spot = { slug: string; pos: THREE.Vector3; phase: number };

export default function Markers() {
  const phase = useIsland((s) => s.phase);
  const focus = useIsland((s) => s.focus);
  const visited = useIsland((s) => s.visited);
  const [spots, setSpots] = useState<Spot[]>([]);
  const groups = useRef<(THREE.Group | null)[]>([]);

  // one shared mesh from the .blend, with its own glowing material; visited ones get a dimmed copy
  const { scene } = useGLTF(INDICATOR_URL, "/draco/");
  const { geo, mat, dim } = useMemo(() => {
    let mesh: THREE.Mesh | undefined;
    scene.traverse((o) => { if (!mesh && (o as THREE.Mesh).isMesh) mesh = o as THREE.Mesh; });
    const geo = mesh!.geometry.clone().scale(mesh!.scale.x, mesh!.scale.y, mesh!.scale.z);
    const mat = (mesh!.material as THREE.MeshStandardMaterial).clone();
    mat.emissiveIntensity = Math.min(mat.emissiveIntensity, 2.2);
    const dim = mat.clone(); dim.transparent = true; dim.opacity = 0.5; dim.emissiveIntensity = 0.4;
    return { geo, mat, dim };
  }, [scene]);

  // anchors are measured once, after the island has loaded
  useFrame(() => {
    if (spots.length || !registry.ready) return;
    const list: Spot[] = [];
    registry.landmarks.forEach((_, slug) => {
      if (slug !== "profile" && !getProject(slug)) return;
      const a = landmarkAnchor(slug);
      if (a) list.push({ slug, pos: a.top.clone().add(new THREE.Vector3(0, 2.6, 0)), phase: list.length * 0.9 });
    });
    setSpots(list);
  });

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const still = island.get().reducedMotion;
    spots.forEach((s, i) => {
      const g = groups.current[i]; if (!g) return;
      g.position.set(s.pos.x, s.pos.y + (still ? 0 : Math.sin(t * 2.2 + s.phase) * 0.45), s.pos.z);
      g.rotation.y = still ? 0 : t * 1.4 + s.phase; // spins on its vertical axis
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
          <group key={s.slug} ref={(g) => { groups.current[i] = g; }} visible={focus !== s.slug} scale={seen ? 0.8 : 1.15}>
            <mesh geometry={geo} material={seen ? dim : mat} onClick={open(s.slug)}
              onPointerOver={() => { document.body.style.cursor = "pointer"; }} onPointerOut={() => { document.body.style.cursor = ""; }} />
          </group>
        );
      })}
    </>
  );
}

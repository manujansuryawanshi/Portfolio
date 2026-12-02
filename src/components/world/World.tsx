"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import { EffectComposer, Bloom, Vignette } from "@react-three/postprocessing";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { projects } from "@/data/projects";
import { StationShapeMesh } from "./Stations";
import styles from "./world.module.css";

const RING = 17;

export const stationPositions: THREE.Vector3[] = projects.map((_, i) => {
  const a = (i / projects.length) * Math.PI * 2;
  return new THREE.Vector3(Math.cos(a) * RING, Math.sin(i * 1.7) * 2.6, Math.sin(a) * RING);
});

type Props = {
  focus: number | null;
  onSelect: (i: number) => void;
  reducedMotion: boolean;
  compact: boolean;
  showLabels: boolean;
};

/* The churning core: an accretion disk (Stellar Exploration) wrapped by a serpent rope (Samudra Manthan). */
function Core({ reducedMotion }: { reducedMotion: boolean }) {
  const disk = useRef<THREE.ShaderMaterial>(null);
  const rope = useRef<THREE.Group>(null);
  const uniforms = useMemo(() => ({ uTime: { value: 0 } }), []);

  const ropeCurve = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 200; i++) {
      const t = (i / 200) * Math.PI * 2;
      pts.push(new THREE.Vector3(Math.cos(t) * 5.2, Math.sin(t * 3) * 0.9, Math.sin(t) * 5.2));
    }
    return new THREE.CatmullRomCurve3(pts, true);
  }, []);

  useFrame((_, dt) => {
    const k = reducedMotion ? 0.1 : 1;
    if (disk.current) disk.current.uniforms.uTime.value += dt * k;
    if (rope.current) rope.current.rotation.y += dt * 0.12 * k;
  });

  return (
    <group rotation={[0.28, 0, 0.12]}>
      <mesh>
        <sphereGeometry args={[2.1, 48, 32]} />
        <meshBasicMaterial color="#000000" />
      </mesh>
      {/* photon ring */}
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[2.2, 0.05, 8, 96]} />
        <meshBasicMaterial color="#fff1d6" toneMapped={false} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[2.6, 9, 160, 1]} />
        <shaderMaterial
          ref={disk}
          transparent
          depthWrite={false}
          side={THREE.DoubleSide}
          blending={THREE.AdditiveBlending}
          uniforms={uniforms}
          vertexShader={`varying vec2 vPos; void main(){ vPos = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`}
          fragmentShader={`
            uniform float uTime; varying vec2 vPos;
            float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
            void main(){
              float r = length(vPos);
              float a = atan(vPos.y, vPos.x);
              float t = (r - 2.6) / 6.4;
              float swirl = a + uTime * (1.6 / (r*0.35)) + r * 0.9;
              float bands = 0.55 + 0.45 * sin(swirl * 6.0 + sin(r * 3.0 + uTime) * 2.0);
              float grain = hash(floor(vec2(swirl * 40.0, r * 30.0)));
              vec3 hot = vec3(1.0, 0.95, 0.85);
              vec3 amber = vec3(1.0, 0.71, 0.28);
              vec3 deep = vec3(0.55, 0.18, 0.08);
              vec3 col = mix(hot, amber, smoothstep(0.0, 0.35, t));
              col = mix(col, deep, smoothstep(0.35, 1.0, t));
              float alpha = (1.0 - smoothstep(0.6, 1.0, t)) * smoothstep(0.0, 0.04, t);
              alpha *= bands * (0.75 + 0.25 * grain);
              gl_FragColor = vec4(col * (1.6 - t), alpha);
            }`}
        />
      </mesh>
      <group ref={rope}>
        <mesh>
          <tubeGeometry args={[ropeCurve, 400, 0.12, 6, true]} />
          <meshStandardMaterial color="#6fe3ff" emissive="#6fe3ff" emissiveIntensity={1.4} toneMapped={false} />
        </mesh>
      </group>
    </group>
  );
}

// Seeded PRNG (mulberry32) keeps the starfield identical on every render and visit.
function mulberry32(start: number) {
  let seed = start;
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeStars(count: number) {
  const rand = mulberry32(1337);
  {
    const g = new THREE.BufferGeometry();
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const amber = new THREE.Color("#ffd59a");
    const cyan = new THREE.Color("#bdefff");
    const white = new THREE.Color("#ffffff");
    for (let i = 0; i < count; i++) {
      const r = 90 + rand() * 160;
      const th = rand() * Math.PI * 2;
      const ph = Math.acos(2 * rand() - 1);
      pos.set([r * Math.sin(ph) * Math.cos(th), r * Math.cos(ph), r * Math.sin(ph) * Math.sin(th)], i * 3);
      const c = rand() < 0.15 ? amber : rand() < 0.3 ? cyan : white;
      col.set([c.r, c.g, c.b], i * 3);
    }
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    return g;
  }
}

function Stars({ count }: { count: number }) {
  const geo = useMemo(() => makeStars(count), [count]);
  return (
    <points geometry={geo}>
      <pointsMaterial size={0.9} sizeAttenuation vertexColors transparent opacity={0.9} />
    </points>
  );
}

function Station({ index, active, dimmed, onSelect, dragged, reducedMotion }: {
  index: number; active: boolean; dimmed: boolean; onSelect: (i: number) => void;
  dragged: React.RefObject<boolean>; reducedMotion: boolean;
}) {
  const p = projects[index];
  const group = useRef<THREE.Group>(null);
  const [hover, setHover] = useState(false);
  const base = stationPositions[index];

  useFrame((state, dt) => {
    const g = group.current;
    if (!g) return;
    const k = reducedMotion ? 0 : 1;
    if (active) {
      // turn the station's front toward the camera, which sits outward from the core
      const face = Math.atan2(base.x, base.z);
      const delta = Math.atan2(Math.sin(face - g.rotation.y), Math.cos(face - g.rotation.y));
      g.rotation.y += delta * (1 - Math.exp(-dt * 3));
    } else {
      g.rotation.y += dt * 0.15 * k;
    }
    g.position.y = Math.sin(state.clock.elapsedTime * 0.6 + index) * 0.3 * k;
    const target = hover || active ? 1.18 : 1;
    g.scale.lerp(new THREE.Vector3(target, target, target), 1 - Math.exp(-dt * 8));
  });

  useEffect(() => {
    document.body.style.cursor = hover ? "pointer" : "";
    return () => { document.body.style.cursor = ""; };
  }, [hover]);

  return (
    <group position={[base.x, base.y, base.z]}>
      <group
        ref={group}
        onPointerOver={(e) => { e.stopPropagation(); setHover(true); }}
        onPointerOut={() => setHover(false)}
        onClick={(e) => { e.stopPropagation(); if (!dragged.current) onSelect(index); }}
      >
        <StationShapeMesh shape={p.shape} color={p.color} />
        {/* invisible hit sphere so small shapes are easy to click */}
        <mesh visible={false}>
          <sphereGeometry args={[2.6, 8, 6]} />
        </mesh>
      </group>
      <pointLight color={p.color} intensity={active ? 30 : 12} distance={9} />
      {/* Html stays mounted (unmounting drei Html mid-render throws); hidden via CSS instead */}
      {(
        <Html position={[0, -3.2, 0]} center zIndexRange={[10, 0]} className={`${styles.labelWrap} ${dimmed ? styles.labelHidden : ""}`}>
          <button
            className={`${styles.label} ${hover ? styles.labelHot : ""}`}
            aria-hidden={dimmed}
            style={{ ["--accent" as string]: p.color }}
            onClick={() => onSelect(index)}
            onPointerEnter={() => setHover(true)}
            onPointerLeave={() => setHover(false)}
            tabIndex={-1}
          >
            <span className="mono">{String(index + 1).padStart(2, "0")}</span> {p.title}
          </button>
        </Html>
      )}
    </group>
  );
}

function CameraRig({ focus, dragged, reducedMotion, compact }: {
  focus: number | null; dragged: React.RefObject<boolean>; reducedMotion: boolean; compact: boolean;
}) {
  const { camera, gl } = useThree();
  const theta = useRef(0.6);
  const phi = useRef(1.18);
  const lookAt = useRef(new THREE.Vector3());
  const drag = useRef<{ x: number; y: number; moved: number } | null>(null);
  const radius = compact ? 62 : 38;

  useEffect(() => {
    const el = gl.domElement;
    const down = (e: PointerEvent) => { drag.current = { x: e.clientX, y: e.clientY, moved: 0 }; dragged.current = false; };
    const move = (e: PointerEvent) => {
      const d = drag.current;
      if (!d) return;
      const dx = e.clientX - d.x, dy = e.clientY - d.y;
      d.moved += Math.abs(dx) + Math.abs(dy);
      if (d.moved > 6) dragged.current = true;
      theta.current -= dx * 0.005;
      phi.current = THREE.MathUtils.clamp(phi.current - dy * 0.004, 0.55, 1.5);
      d.x = e.clientX; d.y = e.clientY;
    };
    const up = () => { drag.current = null; };
    el.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    return () => {
      el.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
  }, [gl, dragged]);

  useFrame((state, dt) => {
    const desiredPos = new THREE.Vector3();
    const desiredLook = new THREE.Vector3();
    if (focus === null) {
      if (!drag.current && !reducedMotion) theta.current += dt * 0.04;
      desiredPos.setFromSphericalCoords(radius, phi.current, theta.current);
    } else {
      const s = stationPositions[focus];
      const out = new THREE.Vector3(s.x, 0, s.z).normalize();
      const side = new THREE.Vector3().crossVectors(out, new THREE.Vector3(0, 1, 0));
      desiredPos.copy(s).addScaledVector(out, compact ? 17 : 13).add(new THREE.Vector3(0, 3, 0));
      // shift the look target so the station sits left of the HUD panel on wide screens,
      // and above the bottom sheet on small screens
      desiredLook.copy(s).addScaledVector(side, compact ? 0 : -4.2).add(new THREE.Vector3(0, compact ? -3.2 : 0.4, 0));
      // keep the hub angle in sync so "back" returns from this side
      theta.current = Math.atan2(out.x, out.z);
    }
    const k = 1 - Math.exp(-dt * (reducedMotion ? 20 : 2.6));
    camera.position.lerp(desiredPos, k);
    lookAt.current.lerp(desiredLook, k);
    camera.lookAt(lookAt.current);
    if (process.env.NODE_ENV !== "production") (window as unknown as { __cam: unknown }).__cam = { camera, scene: state.scene, focus };
  });

  return null;
}

export default function World({ focus, onSelect, reducedMotion, compact, showLabels }: Props) {
  const dragged = useRef(false);
  return (
    <Canvas
      className={styles.canvas}
      dpr={[1, compact ? 1.5 : 1.75]}
      camera={{ fov: compact ? 55 : 45, near: 0.1, far: 600, position: [30, 18, 30] }}
      gl={{ antialias: true, powerPreference: "high-performance" }}
      aria-hidden
    >
      <color attach="background" args={["#0a0e23"]} />
      <fog attach="fog" args={["#0a0e23", 40, 140]} />
      <ambientLight intensity={0.35} color="#8fa2ff" />
      <directionalLight position={[10, 20, 8]} intensity={1.2} color="#ffe2b8" />
      <pointLight position={[0, 0, 0]} intensity={60} distance={40} color="#ffb547" />
      <Stars count={compact ? 1200 : 2600} />
      <Core reducedMotion={reducedMotion} />
      {projects.map((p, i) => (
        <Station
          key={p.slug}
          index={i}
          active={focus === i}
          dimmed={focus !== null || !showLabels}
          onSelect={onSelect}
          dragged={dragged}
          reducedMotion={reducedMotion}
        />
      ))}
      <CameraRig focus={focus} dragged={dragged} reducedMotion={reducedMotion} compact={compact} />
      <EffectComposer>
        <Bloom mipmapBlur intensity={0.9} luminanceThreshold={0.55} luminanceSmoothing={0.2} />
        <Vignette offset={0.3} darkness={0.7} />
      </EffectComposer>
    </Canvas>
  );
}

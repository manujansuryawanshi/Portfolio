"use client";

import { useMemo } from "react";
import * as THREE from "three";
import type { StationShape } from "@/data/projects";

// Procedural low-poly stations. Each shape is a small, readable symbol of its project,
// built from primitives so the world needs no model downloads.

type ShapeProps = { color: string };

const flat = (color: string, emissive = 0) => (
  <meshStandardMaterial color={color} flatShading roughness={0.7} metalness={0.1} emissive={color} emissiveIntensity={emissive} />
);

function Torii({ color }: ShapeProps) {
  return (
    <group>
      {[-1.1, 1.1].map((x) => (
        <mesh key={x} position={[x, 0, 0]}>
          <cylinderGeometry args={[0.16, 0.2, 3, 8]} />
          {flat(color, 0.25)}
        </mesh>
      ))}
      <mesh position={[0, 1.6, 0]}>
        <boxGeometry args={[3.4, 0.28, 0.36]} />
        {flat(color, 0.25)}
      </mesh>
      <mesh position={[0, 1.95, 0]} rotation={[0, 0, 0]}>
        <boxGeometry args={[4, 0.22, 0.42]} />
        {flat("#2a1720")}
      </mesh>
      <mesh position={[0, 1.05, 0]}>
        <boxGeometry args={[2.6, 0.16, 0.24]} />
        {flat(color, 0.25)}
      </mesh>
    </group>
  );
}

function Arch({ color }: ShapeProps) {
  return (
    <group>
      <mesh position={[0, 0.2, 0]}>
        <torusGeometry args={[1.3, 0.3, 4, 10, Math.PI]} />
        {flat("#6b7280")}
      </mesh>
      {[-1.3, 1.3].map((x) => (
        <mesh key={x} position={[x, -0.6, 0]}>
          <boxGeometry args={[0.6, 1.6, 0.6]} />
          {flat("#575e6b")}
        </mesh>
      ))}
      <mesh position={[0, -1.4, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[2.4, 12]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.5} transparent opacity={0.75} />
      </mesh>
      {[-0.5, 0.5].map((x) => (
        <mesh key={x} position={[x, -1.1, 1.2]}>
          <cylinderGeometry args={[0.16, 0.16, 0.4, 8]} />
          <meshStandardMaterial color="#ffe08a" emissive="#ffcc55" emissiveIntensity={2} />
        </mesh>
      ))}
    </group>
  );
}

function Loop({ color }: ShapeProps) {
  return (
    <group>
      <mesh position={[0, 0.4, 0]}>
        <torusGeometry args={[1.2, 0.14, 6, 24]} />
        {flat(color, 0.6)}
      </mesh>
      <mesh position={[0, -0.85, 0]}>
        <boxGeometry args={[4.2, 0.08, 0.6]} />
        {flat(color, 0.6)}
      </mesh>
      <mesh position={[-1.4, -0.65, 0]}>
        <boxGeometry args={[0.6, 0.28, 0.32]} />
        {flat("#3b82f6", 0.3)}
      </mesh>
    </group>
  );
}

function WarliFigure({ position, rotation }: { position: [number, number, number]; rotation: number }) {
  // The Warli human: a circle head on two triangles meeting at the waist.
  const mat = <meshStandardMaterial color="#f5efe0" emissive="#f5efe0" emissiveIntensity={0.35} flatShading />;
  return (
    <group position={position} rotation={[0, rotation, 0]}>
      <mesh position={[0, 0.62, 0]}>
        <sphereGeometry args={[0.12, 6, 4]} />
        {mat}
      </mesh>
      <mesh position={[0, 0.36, 0]} rotation={[Math.PI, 0, 0]}>
        <coneGeometry args={[0.18, 0.36, 3]} />
        {mat}
      </mesh>
      <mesh position={[0, 0.0, 0]}>
        <coneGeometry args={[0.18, 0.36, 3]} />
        {mat}
      </mesh>
    </group>
  );
}

function Warli({ color }: ShapeProps) {
  const ring = useMemo(() => Array.from({ length: 9 }, (_, i) => (i / 9) * Math.PI * 2), []);
  return (
    <group>
      <mesh position={[0, -0.25, 0]}>
        <cylinderGeometry args={[2, 2.1, 0.3, 14]} />
        <meshStandardMaterial color="#8a4b2f" flatShading />
      </mesh>
      <mesh position={[0, -0.08, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.85, 1.95, 32]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.4} />
      </mesh>
      {ring.map((a, i) => (
        <WarliFigure key={i} position={[Math.cos(a) * 1.35, 0.1, Math.sin(a) * 1.35]} rotation={-a} />
      ))}
      <mesh position={[0, 0.5, 0]}>
        <octahedronGeometry args={[0.35, 0]} />
        <meshStandardMaterial color="#ffd27a" emissive="#ffb547" emissiveIntensity={1.4} flatShading />
      </mesh>
    </group>
  );
}

function Mountain({ color }: ShapeProps) {
  const coil = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 120; i++) {
      const t = i / 120;
      const r = 1.35 - t * 0.85;
      pts.push(new THREE.Vector3(Math.cos(t * Math.PI * 7) * r, -1.2 + t * 2.4, Math.sin(t * Math.PI * 7) * r));
    }
    return new THREE.CatmullRomCurve3(pts);
  }, []);
  return (
    <group>
      <mesh>
        <coneGeometry args={[1.25, 3, 7]} />
        {flat("#3d4a63")}
      </mesh>
      <mesh>
        <tubeGeometry args={[coil, 160, 0.09, 5, false]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={1.1} />
      </mesh>
      <mesh position={[0, -1.6, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[2.2, 16]} />
        <meshStandardMaterial color="#dfe8ff" emissive="#a9c2ff" emissiveIntensity={0.35} transparent opacity={0.7} />
      </mesh>
    </group>
  );
}

function Ship({ color }: ShapeProps) {
  return (
    <group rotation={[0.15, 0, 0]}>
      <mesh rotation={[Math.PI / 2, 0, 0]} scale={[0.7, 1.8, 0.45]}>
        <octahedronGeometry args={[1, 0]} />
        {flat("#40444f")}
      </mesh>
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh position={[s * 1.05, -0.05, 0.3]} rotation={[0, 0, s * -0.12]}>
            <boxGeometry args={[1.5, 0.08, 0.9]} />
            {flat("#555a66")}
          </mesh>
          <mesh position={[s * 0.55, 0, 1.25]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.22, 0.26, 0.6, 8]} />
            {flat("#2d3038")}
          </mesh>
          <mesh position={[s * 0.55, 0, 1.6]}>
            <sphereGeometry args={[0.2, 8, 6]} />
            <meshStandardMaterial color={color} emissive={color} emissiveIntensity={3} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function Dome({ color }: ShapeProps) {
  return (
    <group>
      <mesh>
        <icosahedronGeometry args={[1.8, 1]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.9} wireframe />
      </mesh>
      <mesh>
        <icosahedronGeometry args={[1.76, 1]} />
        <meshStandardMaterial color={color} transparent opacity={0.08} />
      </mesh>
      {[0, 1, 2].map((i) => (
        <mesh key={i} position={[Math.cos(i * 2.1) * 0.8, 0.1 * i - 0.2, Math.sin(i * 2.1) * 0.8]} rotation={[0, -i * 2.1, 0]}>
          <planeGeometry args={[0.7, 0.45]} />
          <meshStandardMaterial color="#e9ddff" emissive="#e9ddff" emissiveIntensity={0.8} side={THREE.DoubleSide} />
        </mesh>
      ))}
    </group>
  );
}

function Vault({ color }: ShapeProps) {
  const crates: [number, number, number, number][] = [
    [-0.7, -0.7, 0, 1.1],
    [0.55, -0.75, 0.2, 1],
    [-0.1, 0.35, 0.05, 0.95],
    [0.9, 0.2, -0.4, 0.6],
  ];
  return (
    <group>
      {crates.map(([x, y, z, s], i) => (
        <mesh key={i} position={[x, y, z]} rotation={[0, i * 0.4, 0]}>
          <boxGeometry args={[s, s, s]} />
          <meshStandardMaterial color={i === 2 ? color : "#59636e"} metalness={0.5} roughness={0.4} flatShading />
        </mesh>
      ))}
      <mesh position={[-0.1, 0.35, 0.05]} rotation={[0, 0.8, 0]}>
        <boxGeometry args={[1.0, 1.0, 1.0]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.6} wireframe />
      </mesh>
    </group>
  );
}

export function StationShapeMesh({ shape, color }: { shape: StationShape; color: string }) {
  switch (shape) {
    case "torii": return <Torii color={color} />;
    case "arch": return <Arch color={color} />;
    case "loop": return <Loop color={color} />;
    case "warli": return <Warli color={color} />;
    case "mountain": return <Mountain color={color} />;
    case "ship": return <Ship color={color} />;
    case "dome": return <Dome color={color} />;
    case "vault": return <Vault color={color} />;
  }
}

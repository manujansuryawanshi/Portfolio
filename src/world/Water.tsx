"use client";
// Faceted low-poly sea: vertex waves in the shader + flat shading.
// Colours come from the atmosphere (day, sunset, night) and blend from shallows to deep sea.
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { atmos } from "./Atmosphere";

export default function Water({ calm = false, segments = 140 }: { calm?: boolean; segments?: number }) {
  const uniforms = useRef({
    uTime: { value: 0 }, uAmp: { value: calm ? 0.12 : 0.35 },
    uShallow: { value: atmos.water[0] }, uMid: { value: atmos.water[1] }, uDeep: { value: atmos.water[2] },
  });
  const material = useMemo(() => {
    const m = new THREE.MeshStandardMaterial({ color: "#2ec4c9", roughness: 0.18, metalness: 0.0, flatShading: true, transparent: true, opacity: 0.94 });
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, uniforms.current);
      sh.vertexShader = sh.vertexShader
        .replace("#include <common>", `#include <common>\nuniform float uTime; uniform float uAmp; varying vec3 vW;`)
        .replace("#include <begin_vertex>", `#include <begin_vertex>
          vec4 wp = modelMatrix * vec4(position, 1.0);
          float w = sin(wp.x*0.12 + uTime*0.9) * cos(wp.z*0.10 + uTime*0.7) + sin((wp.x+wp.z)*0.21 + uTime*1.3)*0.5;
          transformed.z += w * uAmp;
          vW = wp.xyz;`);
      sh.fragmentShader = sh.fragmentShader
        .replace("#include <common>", `#include <common>\nvarying vec3 vW; uniform vec3 uShallow; uniform vec3 uMid; uniform vec3 uDeep;`)
        .replace("#include <color_fragment>", `#include <color_fragment>
          float r = length(vW.xz - vec2(0.0, 2.0));
          vec3 c = mix(uShallow, uMid, smoothstep(34.0, 46.0, r));
          c = mix(c, uDeep, smoothstep(55.0, 140.0, r));
          diffuseColor.rgb = c;`);
    };
    return m;
  }, []);
  useFrame((_, dt) => { uniforms.current.uTime.value += dt; uniforms.current.uAmp.value = calm ? 0.12 : 0.35; });
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.05, 0]} receiveShadow material={material}>
      <planeGeometry args={[420, 420, segments, segments]} />
    </mesh>
  );
}

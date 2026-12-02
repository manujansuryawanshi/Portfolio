"use client";
// In a headset the HTML panes cannot render, so the same content is drawn as a
// 3D glass slab with real text. Point and pull the trigger on "Close" to dismiss.
import { RoundedBox, Text } from "@react-three/drei";
import { useXR } from "@react-three/xr";
import { getProject, pilot } from "@/data/projects";
import { island, useIsland } from "@/state/store";
import { landmarkAnchor } from "./registry";

const FONT = undefined; // drei Text default font; swap for a hosted .woff to match the site type

export default function VRPanel() {
  const session = useXR((s) => s.session);
  const focus = useIsland((s) => s.focus);
  if (!session || !focus) return null;
  const a = landmarkAnchor(focus);
  if (!a) return null;
  const p = getProject(focus);
  const title = focus === "profile" ? pilot.name : p?.title ?? focus;
  const body = focus === "profile" ? pilot.bio : `${p?.kind}\n\n${p?.summary}\n\n${p?.mechanic.name}: ${p?.mechanic.text}`;
  const pos: [number, number, number] = [a.top.x, a.top.y + 2.5, a.top.z + 2];
  return (
    <group position={pos}>
      <RoundedBox args={[6, 4.2, 0.08]} radius={0.3} smoothness={6}>
        <meshPhysicalMaterial color="#e6f3fb" transparent opacity={0.35} roughness={0.15} clearcoat={1} />
      </RoundedBox>
      <Text font={FONT} position={[-2.7, 1.65, 0.06]} anchorX="left" anchorY="top" fontSize={0.34} color="#ffffff" outlineWidth={0.008} outlineColor="#0e3a44" maxWidth={5.4}>{title}</Text>
      <Text font={FONT} position={[-2.7, 1.05, 0.06]} anchorX="left" anchorY="top" fontSize={0.15} lineHeight={1.4} color="#ffffff" outlineWidth={0.004} outlineColor="#0e3a44" maxWidth={5.4}>{body}</Text>
      <group position={[2.2, -1.75, 0.08]} onClick={() => island.close()}>
        <RoundedBox args={[1.2, 0.42, 0.06]} radius={0.2} smoothness={4}>
          <meshStandardMaterial color="#ffb547" emissive="#ffb547" emissiveIntensity={0.4} />
        </RoundedBox>
        <Text font={FONT} position={[0, 0, 0.05]} fontSize={0.16} color="#3a2200">Close</Text>
      </group>
    </group>
  );
}

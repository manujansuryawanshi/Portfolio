"use client";
// The glass project pane, pinned in 3D space beside the landmark the camera is framing.
// It keeps the last project mounted briefly so closing plays the exit animation.
import { Html } from "@react-three/drei";
import { useEffect, useState } from "react";
import { useIsland } from "@/state/store";
import { ProjectPane } from "@/ui/screens";
import { landmarkAnchor } from "./registry";

export default function WorldPane() {
  const focus = useIsland((s) => s.focus);
  const phase = useIsland((s) => s.phase);
  const compact = useIsland((s) => s.compact);
  // the VR preview shows projects on its own 3D panel, so the desktop pane stays out of the way
  const vrSim = useIsland((s) => s.vrSim);
  const open = phase === "focus" && !!focus && focus !== "profile" && !compact && !vrSim;
  const [slug, setSlug] = useState<string | null>(open ? focus : null);
  const [closing, setClosing] = useState(false);

  if (open && focus !== slug) { setSlug(focus); setClosing(false); }
  if (!open && slug && !closing) setClosing(true);
  useEffect(() => {
    if (!closing) return;
    const t = setTimeout(() => { setSlug(null); setClosing(false); }, 300);
    return () => clearTimeout(t);
  }, [closing]);

  if (!slug) return null;
  const a = landmarkAnchor(slug);
  if (!a) return null;
  return (
    <Html position={[a.center.x, a.center.y + a.radius * 0.2, a.center.z]} zIndexRange={[40, 20]}>
      {/* offset so the pane floats to the right of the landmark */}
      <div data-state={closing ? "closed" : "open"} style={{ transform: "translate(10vw, -50%)" }}>
        <ProjectPane slug={slug} />
      </div>
    </Html>
  );
}

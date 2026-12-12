"use client";
// Desktop VR preview HUD (store.vrSim): the white gaze dot in the centre and a controls bar.
// The 3D side lives in src/world/vr (VRLocomotion moves you, VRUI is the menu). Clicks in the world
// are aimed through the dot because WorldCanvas points every pointer ray at the screen centre in this mode.
import { useEffect, useState } from "react";
import { island, useIsland } from "@/state/store";
import { GlassButton, GlassChip } from "./Glass";
import s from "./vrpreview.module.css";

export default function VRPreview() {
  const [locked, setLocked] = useState(false);
  const [hot, setHot] = useState(false);
  const flying = useIsland((x) => x.phase === "fly"); // the hammer flight HUD takes the bottom bar's place

  useEffect(() => {
    const lock = () => setLocked(!!document.pointerLockElement);
    // the world sets body cursor to "pointer" over anything clickable; mirror that on the dot
    const watch = new MutationObserver(() => setHot(document.body.style.cursor === "pointer"));
    watch.observe(document.body, { attributes: true, attributeFilter: ["style"] });
    // Esc while the mouse is free leaves the preview (the first Esc only frees the mouse)
    const key = (e: KeyboardEvent) => { if (e.key === "Escape" && !document.pointerLockElement) island.exitVRPreview(); };
    document.addEventListener("pointerlockchange", lock);
    window.addEventListener("keydown", key);
    return () => { document.removeEventListener("pointerlockchange", lock); window.removeEventListener("keydown", key); watch.disconnect(); };
  }, []);

  return (
    <>
      <div className={s.dot} data-hot={hot || undefined} aria-hidden />
      {!flying && <div className={s.bar}>
        {locked ? (
          <GlassChip className={s.keys}>
            <b>Mouse</b> look <b>Click</b> select <b>Hold right-click</b> teleport <b>Q E</b> turn <b>M</b> menu <b>Esc</b> free mouse
          </GlassChip>
        ) : (
          <>
            <GlassChip className={s.keys}>VR preview. Click the world to look around with the mouse.</GlassChip>
            <GlassButton size="sm" onClick={() => island.exitVRPreview()}>Exit preview</GlassButton>
          </>
        )}
      </div>}
    </>
  );
}

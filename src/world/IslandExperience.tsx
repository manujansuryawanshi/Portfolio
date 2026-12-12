"use client";
// Page shell for the island: mounts the 3D canvas and the Liquid Glass UI for each phase.
import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { createXRStore } from "@react-three/xr";
import { projects } from "@/data/projects";
import { island, useIsland } from "@/state/store";
import {
  NameBadge, BottomNav, LoadingPill, WelcomePanel, ProfileCard, ProjectGrid, MobileSheet, VRPrompt,
  SettingsPanel, DriveHUD, FlyHUD, Toaster, ContactSheet, screenStyles as s,
} from "@/ui/screens";
import { GlassChip, Presence, glassClass as g } from "@/ui/Glass";
import VRPreview from "@/ui/VRPreview";
import CloudReveal, { preloadClouds } from "@/ui/CloudReveal";
import { muteAmbience, setSound } from "./audio";

const WorldCanvas = dynamic(() => import("./WorldCanvas"), { ssr: false });
const xrStore = createXRStore({ emulate: false });

export default function IslandExperience() {
  const phase = useIsland((x) => x.phase);
  const overlay = useIsland((x) => x.overlay);
  const progress = useIsland((x) => x.progress);
  const compact = useIsland((x) => x.compact);
  const sound = useIsland((x) => x.sound);
  const settings = useIsland((x) => x.settings);
  const vrSim = useIsland((x) => x.vrSim);
  const [vrOk, setVrOk] = useState<boolean | null>(null);

  // environment + saved settings -> store
  useEffect(() => { preloadClouds(); }, []);
  useEffect(() => {
    island.loadSettings();
    const mqC = window.matchMedia("(max-width: 820px)");
    const mqR = window.matchMedia("(prefers-reduced-motion: reduce)");
    const upd = () => island.set({ compact: mqC.matches, reducedMotion: mqR.matches || island.get().settings.motion === "reduced" });
    upd(); mqC.addEventListener("change", upd); mqR.addEventListener("change", upd);
    (navigator.xr ? navigator.xr.isSessionSupported("immersive-vr") : Promise.resolve(false))
      .then(setVrOk).catch(() => setVrOk(false));
    return () => { mqC.removeEventListener("change", upd); mqR.removeEventListener("change", upd); };
  }, []);

  useEffect(() => {
    const os = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    island.set({ reducedMotion: os || settings.motion === "reduced" });
  }, [settings.motion]);

  useEffect(() => {
    setSound(sound, { volume: settings.volume, ambience: settings.ambience });
  }, [sound, settings.volume, settings.ambience]);
  useEffect(() => muteAmbience, []);

  // keyboard: Esc closes, arrows move between projects, Enter skips the intro (driving keys live in BoatDriver)
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const st = island.get();
      if (st.phase === "drive" || st.phase === "fly") return;
      if (e.key === "Escape") { if (st.overlay) island.set({ overlay: null, ...(st.focus === "profile" ? { focus: null, phase: "hub" } : {}) }); else if (st.focus) island.close(); }
      if (st.phase === "intro" && (e.key === "Enter" || e.key === " ")) island.set({ phase: "welcome" });
      if ((e.key === "ArrowRight" || e.key === "ArrowLeft") && (st.phase === "hub" || st.phase === "focus") && !st.overlay) {
        const i = st.focus ? projects.findIndex((p) => p.slug === st.focus) : -1;
        const d = e.key === "ArrowRight" ? 1 : -1;
        const n = i < 0 ? (d > 0 ? 0 : projects.length - 1) : (i + d + projects.length) % projects.length;
        island.open(projects[n].slug);
      }
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, []);

  const enterVR = async () => {
    island.set({ overlay: null, phase: "hub" });
    try { await xrStore.enterVR(); } catch { setVrOk(false); island.set({ overlay: "vr" }); }
  };

  // VR preview without a headset: same 3D menu and teleport, driven by mouse and keyboard
  const previewVR = () => island.set({ overlay: null, phase: "hub", focus: null, vrSim: true });

  const inWorld = (phase === "hub" || phase === "focus") && !vrSim;
  return (
    <main>
      <WorldCanvas xrStore={xrStore} />

      <Presence show={phase === "loading"} className={s.center} exitMs={320}><LoadingPill progress={progress} /></Presence>
      {phase === "intro" && <CloudReveal />}
      {phase === "intro" && (
        <button className={cx2(s.hint, s.hintBtn)} onClick={() => island.set({ phase: "welcome" })} style={{ border: 0, background: "none" }}>
          <GlassChip>Skip the boat ride</GlassChip>
        </button>
      )}
      <Presence show={phase === "welcome"} className={s.center}><WelcomePanel onEnter={() => island.set({ phase: "hub" })} /></Presence>

      {(inWorld || phase === "drive" || phase === "fly") && <NameBadge />}
      {inWorld && <BottomNav />}
      {phase === "hub" && !overlay && !vrSim && <GlassChip className={s.hint}>{compact ? "Drag to look around. Tap a landmark to open a project." : "Drag to look around. Click a landmark to open a project. Double-click the boat to sail."}</GlassChip>}
      <Presence show={phase === "drive"}><DriveHUD /></Presence>
      <Presence show={phase === "fly"}><FlyHUD /></Presence>

      <Presence show={overlay === "profile"} className={s.overlayLeft}><ProfileCard /></Presence>
      {(["grid", "settings", "vr", "contact"] as const).map((o) => (
        <Presence key={o} show={overlay === o}>
          <div className={g.backdrop} onClick={() => island.set({ overlay: null })} />
          <div className={s.overlay} onClick={(e) => { if (e.target === e.currentTarget) island.set({ overlay: null }); }}>
            {o === "grid" ? <ProjectGrid /> : o === "settings" ? <SettingsPanel /> : o === "contact" ? <ContactSheet onClose={() => island.set({ overlay: null })} /> : <VRPrompt supported={vrOk} onEnter={enterVR} onPreview={previewVR} />}
          </div>
        </Presence>
      ))}
      <Presence show={compact && inWorld && !overlay}><MobileSheet /></Presence>
      {vrSim && <VRPreview />}
      <Toaster />
    </main>
  );
}

const cx2 = (...c: string[]) => c.join(" ");

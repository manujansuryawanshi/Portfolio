"use client";
// Tiny global store for the island experience (no extra dependency).
// Any component reads with useIsland(selector) and writes with island.set(...).
// Visitor settings persist in localStorage.
import { useSyncExternalStore } from "react";
import { projects } from "@/data/projects";

// every project is a discoverable landmark
const discoverables = projects.map((p) => p.slug);
const titles: Record<string, string> = Object.fromEntries(projects.map((p) => [p.slug, p.title]));
export const TOTAL_DISCOVERABLE = discoverables.length;

export type Phase = "loading" | "intro" | "welcome" | "hub" | "focus" | "drive" | "fly";
export type Overlay = null | "profile" | "grid" | "vr" | "settings" | "contact";
export type GlassStyle = "liquid" | "frosted" | "opaque";
export type ColorTheme = "seaglass" | "lavender" | "peach" | "butter" | "rose" | "marigold";
export type Quality = "low" | "medium" | "high";
export type TimeOfDay = "live" | "day" | "sunset" | "night";
export type Look = "painted" | "toon" | "classic";

export type Settings = {
  quality: Quality;        // pixel ratio, shadows, post effects
  dof: boolean;            // tilt-shift depth of field
  dofStrength: number;     // 0..1
  bloom: boolean;
  volume: number;          // 0..1 master
  ambience: boolean;       // ocean sound bed
  effects: boolean;        // click sounds
  timeOfDay: TimeOfDay;    // "live" follows the clock in Pune
  motion: "full" | "reduced";
  glass: GlassStyle;        // material for every glass surface
  theme: ColorTheme;        // pastel accent colour
  look: Look;               // painted (toon + paint filter), toon (cel only), classic (PBR)
};

export const defaultSettings: Settings = {
  quality: "high", dof: true, dofStrength: 0, bloom: true,
  volume: 0.6, ambience: true, effects: true, timeOfDay: "live", motion: "full",
  glass: "opaque", theme: "marigold", look: "painted",
};

export type IslandState = {
  phase: Phase;
  focus: string | null;     // project slug the camera is framing
  hovered: string | null;   // project slug under the pointer
  overlay: Overlay;
  sound: boolean;           // master on/off (top-level toggle)
  progress: number;         // 0..1 model loading
  compact: boolean;         // small screen layout
  reducedMotion: boolean;   // OS preference or settings
  settings: Settings;
  boatSpeed: number;        // live readout while driving (knots, for the HUD)
  visited: string[];        // projects this visitor has opened (saved)
  toasts: Toast[];          // iOS-style banners
  vrSim: boolean;           // VR preview on a desktop: mouse look, right-click teleport, gaze dot (no headset)
};

export type Toast = { id: number; title: string; body?: string; kind?: "discover" | "reward" | "info" };

const initial: IslandState = {
  phase: "loading", focus: null, hovered: null, overlay: null,
  sound: true, progress: 0, compact: false, reducedMotion: false,
  settings: defaultSettings, boatSpeed: 0, visited: [], toasts: [], vrSim: false,
};
const VKEY = "island.visited.v1";
let toastId = 0;

let state = initial;
const subs = new Set<() => void>();
const KEY = "island.settings.v2"; // bump when defaults change so old saved settings reset

export const island = {
  get: () => state,
  set(patch: Partial<IslandState> | ((s: IslandState) => Partial<IslandState>)) {
    const p = typeof patch === "function" ? patch(state) : patch;
    state = { ...state, ...p };
    subs.forEach((f) => f());
  },
  subscribe(f: () => void) { subs.add(f); return () => { subs.delete(f); }; },
  /** open a project: camera flies there and its glass pane opens */
  open(slug: string) { island.set({ focus: slug, phase: "focus", overlay: null }); island.visit(slug); },
  /** record a discovery; banner on first visit, reward when every project is found */
  visit(slug: string) {
    if (state.visited.includes(slug) || !discoverables.includes(slug)) return;
    const visited = [...state.visited, slug];
    island.set({ visited });
    try { localStorage.setItem(VKEY, JSON.stringify(visited)); } catch {}
    const n = visited.length, total = discoverables.length;
    if (n === total) island.toast({ title: "You explored the whole island", body: "Thanks for looking around. I would love to hear what you think.", kind: "reward" });
    else island.toast({ title: `Discovered: ${titles[slug] ?? slug}`, body: `${n} of ${total} landmarks explored`, kind: "discover" });
  },
  toast(t: Omit<Toast, "id">) {
    const id = ++toastId;
    island.set({ toasts: [...state.toasts, { ...t, id }] });
    setTimeout(() => island.dismiss(id), t.kind === "reward" ? 9000 : 3800);
  },
  dismiss(id: number) { island.set({ toasts: state.toasts.filter((x) => x.id !== id) }); },
  close() { island.set({ focus: null, phase: "hub" }); },
  /** Easter egg: the hammer on the Torii ring. Only someone who has seen every project can lift it,
      and then they can fly round the island with it. Returns true when it lifts. */
  tryLiftHammer() {
    const n = state.visited.length, total = discoverables.length;
    if (n < total) {
      island.toast({ title: "It won't budge", body: `Only the worthy may lift it. Explore every landmark first (${n} of ${total}).`, kind: "info" });
      return false;
    }
    island.toast({ title: "You are worthy", body: "W A S D to fly, Q up, E down, Shift for speed. Esc puts it back.", kind: "discover" });
    island.set({ phase: "fly", focus: null, overlay: null, hovered: null });
    return true;
  },
  /** leave the desktop VR preview: always land back in the plain hub view, never on a landmark that
      was opened inside the preview (that left the camera framing it with the orbit controls locked) */
  exitVRPreview() { island.set({ vrSim: false, phase: "hub", focus: null, overlay: null, hovered: null }); },
  setting<K extends keyof Settings>(k: K, v: Settings[K]) {
    const settings = { ...state.settings, [k]: v };
    island.set({ settings });
    applyVisualSettings(settings);
    try { localStorage.setItem(KEY, JSON.stringify(settings)); } catch {}
  },
  loadSettings() {
    try {
      const v = localStorage.getItem(VKEY);
      if (v) island.set({ visited: (JSON.parse(v) as string[]).filter((x) => discoverables.includes(x)) });
    } catch {}
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const saved = { ...defaultSettings, ...JSON.parse(raw) } as Settings;
        // the old blue "sky" theme was retired: move anyone who picked it to the default
        if (!["seaglass", "lavender", "peach", "butter", "rose", "marigold"].includes(saved.theme)) saved.theme = defaultSettings.theme;
        island.set({ settings: saved });
      }
    } catch {}
    applyVisualSettings();
  },
  resetSettings() { island.set({ settings: defaultSettings }); applyVisualSettings(defaultSettings); try { localStorage.removeItem(KEY); } catch {} },
};

/** reflect visual settings on <html> so CSS can switch the glass material and accent colour */
export function applyVisualSettings(st: Settings = state.settings) {
  if (typeof document === "undefined") return;
  document.documentElement.dataset.glass = st.glass;
  document.documentElement.dataset.theme = st.theme;
}

export function useIsland<T>(sel: (s: IslandState) => T): T {
  return useSyncExternalStore(island.subscribe, () => sel(state), () => sel(initial));
}

/** effective time of day ("live" resolves from the clock in India Standard Time) */
export function resolveTimeOfDay(t: TimeOfDay, now = new Date()): Exclude<TimeOfDay, "live"> {
  if (t !== "live") return t;
  const h = (now.getUTCHours() + 5.5) % 24;
  if (h >= 6.5 && h < 17) return "day";
  if ((h >= 17 && h < 19.5) || (h >= 5.5 && h < 6.5)) return "sunset";
  return "night";
}

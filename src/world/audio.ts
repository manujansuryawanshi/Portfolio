// Sound for the whole site, made with WebAudio. Two parts:
// 1. Ocean ambience (procedural, no file): only the island page turns it on, through setSound().
// 2. UI sounds: short clips in public/sounds (from Pixabay, plus a wooden click), played by uiSound().
//    They read the visitor's settings (sound on, click sounds on, volume) each time, so every page
//    respects them, not just the island.
// Browsers keep audio silent until the first tap or key press: clips decode early, the speakers unlock on that press.
import { island } from "@/state/store";

let ctx: AudioContext | null = null;
let master: GainNode | null = null;      // ambience volume
let ambienceBus: GainNode | null = null;
let ambienceStarted = false;
let uiBus: GainNode | null = null;       // UI sounds go straight to the speakers, scaled per play

// each clip: where the hit starts (skips the silent lead), how long to play (cuts the silent tail),
// and how loud it sits next to the others
type Clip = { off: number; len: number; gain: number };
export const CLIPS = {
  tap: { off: 0.015, len: 0.2, gain: 0.7 },       // wooden click: every button and link
  hover: { off: 0.02, len: 0.25, gain: 0.1 },     // soft tick when the pointer reaches something clickable
  open: { off: 0.025, len: 0.45, gain: 0.32 },    // a panel or sheet opens
  close: { off: 0.02, len: 0.3, gain: 0.32 },     // it closes
  toggle: { off: 0.025, len: 0.15, gain: 0.45 },  // switches, segmented controls, checkboxes
  discover: { off: 0.02, len: 0.9, gain: 0.42 },  // first visit to a landmark
  reward: { off: 0.19, len: 1.3, gain: 0.5 },     // every landmark found
  whoosh: { off: 0.12, len: 1.1, gain: 0.28 },    // camera flies somewhere, VR teleport
  // the Mjolnir easter egg (Pixabay, DRAGON-STUDIO): thunder as it lifts, a thud as it lands,
  // and a wind bed that loops while you fly (played by hammerWind, not uiSound)
  "hammer-lift": { off: 0, len: 4.4, gain: 0.55 },
  "hammer-land": { off: 0, len: 2.05, gain: 0.6 },
  "hammer-wind": { off: 0, len: 13.3, gain: 0.5 },
} satisfies Record<string, Clip>;
export type UISound = keyof typeof CLIPS;

const buffers = new Map<UISound, AudioBuffer>();
let loading = false;

function context() {
  if (ctx) return ctx;
  ctx = new AudioContext();
  master = ctx.createGain(); master.gain.value = 0; master.connect(ctx.destination);
  ambienceBus = ctx.createGain(); ambienceBus.gain.value = 1; ambienceBus.connect(master);
  uiBus = ctx.createGain(); uiBus.gain.value = 1; uiBus.connect(ctx.destination);
  // autoplay rules: a context made before any gesture starts suspended, so resume on the first interaction
  if (ctx.state === "suspended") {
    const unlock = () => {
      void ctx?.resume().then(() => {
        if (ctx?.state !== "running") return;
        for (const ev of ["pointerdown", "keydown", "touchend"]) window.removeEventListener(ev, unlock, true);
      });
    };
    for (const ev of ["pointerdown", "keydown", "touchend"]) window.addEventListener(ev, unlock, true);
  }
  return ctx;
}

function startAmbience(c: AudioContext) {
  if (ambienceStarted) return;
  ambienceStarted = true;
  // waves: brown noise -> low-pass -> slow swell
  const len = c.sampleRate * 4; const buf = c.createBuffer(1, len, c.sampleRate); const d = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = last * 3.2; }
  const src = c.createBufferSource(); src.buffer = buf; src.loop = true;
  const lp = c.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 520;
  const swell = c.createGain(); swell.gain.value = 0.35;
  const lfo = c.createOscillator(); lfo.frequency.value = 0.11;
  const lfoGain = c.createGain(); lfoGain.gain.value = 0.25;
  lfo.connect(lfoGain).connect(swell.gain);
  src.connect(lp).connect(swell).connect(ambienceBus!);
  src.start(); lfo.start();
}

/** island page only: master on/off and the ocean bed. UI sounds read the settings themselves. */
export function setSound(on: boolean, opts: { volume?: number; ambience?: boolean } = {}) {
  if (!on && !ctx) return; // nothing to silence yet; don't create an AudioContext before a gesture
  const c = context();
  startAmbience(c);
  if (c.state === "suspended") void c.resume();
  const vol = opts.volume ?? 0.6;
  master!.gain.setTargetAtTime(on ? vol * 0.8 : 0, c.currentTime, 0.3);
  ambienceBus!.gain.setTargetAtTime(opts.ambience === false ? 0 : 1, c.currentTime, 0.3);
}

/** fade the ocean out (leaving the island page) */
export function muteAmbience() {
  if (ctx && master) master.gain.setTargetAtTime(0, ctx.currentTime, 0.3);
}

/** fetch and decode the clips once. Decoding uses an offline context, so this is safe before any
 *  gesture (no autoplay warning) and the clips are ready for the very first press. */
export function loadUISounds() {
  if (loading || typeof OfflineAudioContext === "undefined") return;
  loading = true;
  const decoder = new OfflineAudioContext(1, 1, 44100);
  for (const name of Object.keys(CLIPS) as UISound[]) {
    fetch(`/sounds/${name}.mp3`)
      .then((r) => r.arrayBuffer())
      .then((b) => decoder.decodeAudioData(b))
      .then((buf) => { buffers.set(name, buf); })
      .catch(() => {});
  }
}

/** create / resume the live context; call inside a user gesture (press or key) */
export function unlockAudio() {
  const c = context();
  if (c.state === "suspended") void c.resume();
}

function allowed() {
  const s = island.get();
  return s.sound && s.settings.effects && s.settings.volume > 0;
}

/** play a UI clip; rate shifts the pitch (1 = as recorded), gain scales it */
export function uiSound(name: UISound, { rate = 1, gain = 1 } = {}) {
  // a context resumed in this same gesture may still read "suspended"; nodes scheduled now play once it runs
  if (!ctx || !uiBus || ctx.state === "closed" || !allowed()) return false;
  const buf = buffers.get(name);
  if (!buf) return false;
  const clip: Clip = CLIPS[name];
  const t = ctx.currentTime;
  const len = clip.len / rate;
  const src = ctx.createBufferSource(); src.buffer = buf; src.playbackRate.value = rate;
  const g = ctx.createGain();
  const level = clip.gain * gain * island.get().settings.volume;
  // short fade in and out so cutting the clip never clicks
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(level, t + 0.004);
  g.gain.setValueAtTime(level, t + len * 0.7);
  g.gain.linearRampToValueAtTime(0, t + len);
  src.connect(g).connect(uiBus);
  src.start(t, clip.off, clip.len + 0.02);
  src.stop(t + len + 0.02);
  return true;
}

// island props: the wooden click, pitched per motion (falls back to a synth blip until clips load)
const PITCH: Record<string, number> = { squash: 330, sway: 220, hop: 520, launch: 140, spin: 440, punch: 180, glow: 660, press: 300, jiggle: 380 };

export function sfx(kind: string) {
  const f = PITCH[kind] ?? 300;
  if (kind === "glow" ? uiSound("toggle", { rate: 1.2 }) : uiSound("tap", { rate: f / 330, gain: 0.8 })) return;
  if (!ctx || !uiBus || ctx.state === "closed" || !allowed()) return;
  const t = ctx.currentTime;
  const o = ctx.createOscillator(); const g = ctx.createGain();
  o.type = kind === "glow" ? "sine" : "triangle";
  o.frequency.setValueAtTime(f * 1.6, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.12);
  const v = 0.25 * island.get().settings.volume;
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
  o.connect(g).connect(uiBus); o.start(t); o.stop(t + 0.4);
}

// ---- hammer flight wind: one looping bed; louder, brighter and a touch faster with speed ----
let wind: { src: AudioBufferSourceNode; gain: GainNode; lp: BiquadFilterNode } | null = null;

/** level 0..1 (0 fades it out and stops it); call every frame or so while flying */
export function hammerWind(level: number) {
  if (!ctx || !uiBus || ctx.state === "closed") return;
  const on = level > 0.001 && allowed();
  if (!on) {
    if (wind) {
      const w = wind; wind = null;
      w.gain.gain.setTargetAtTime(0, ctx.currentTime, 0.25);
      w.src.stop(ctx.currentTime + 1.2);
    }
    return;
  }
  const buf = buffers.get("hammer-wind");
  if (!buf) return;
  if (!wind) {
    const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
    const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 900;
    const gain = ctx.createGain(); gain.gain.value = 0;
    src.connect(lp).connect(gain).connect(uiBus);
    src.start();
    wind = { src, gain, lp };
  }
  const t = ctx.currentTime;
  const vol = CLIPS["hammer-wind"].gain * island.get().settings.volume;
  wind.gain.gain.setTargetAtTime(vol * (0.25 + 0.75 * level), t, 0.15);
  wind.lp.frequency.setTargetAtTime(700 + 5000 * level, t, 0.2);
  wind.src.playbackRate.setTargetAtTime(0.9 + 0.3 * level, t, 0.2);
}

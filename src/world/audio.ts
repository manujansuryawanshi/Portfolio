// Procedural sound: ocean ambience + small click sounds, made with WebAudio.
// No audio files to download. Sound is on by default; browsers keep it silent until the first tap or key press.
let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let ambienceBus: GainNode | null = null;
let effectsOn = true;
let enabled = false;

function ensure() {
  if (ctx) return ctx;
  ctx = new AudioContext();
  master = ctx.createGain(); master.gain.value = 0; master.connect(ctx.destination);
  ambienceBus = ctx.createGain(); ambienceBus.gain.value = 1; ambienceBus.connect(master);
  // waves: brown noise -> low-pass -> slow swell
  const len = ctx.sampleRate * 4; const buf = ctx.createBuffer(1, len, ctx.sampleRate); const d = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = last * 3.2; }
  const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
  const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 520;
  const swell = ctx.createGain(); swell.gain.value = 0.35;
  const lfo = ctx.createOscillator(); lfo.frequency.value = 0.11;
  const lfoGain = ctx.createGain(); lfoGain.gain.value = 0.25;
  lfo.connect(lfoGain).connect(swell.gain);
  src.connect(lp).connect(swell).connect(ambienceBus);
  src.start(); lfo.start();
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

export function setSound(on: boolean, opts: { volume?: number; ambience?: boolean; effects?: boolean } = {}) {
  enabled = on;
  effectsOn = opts.effects ?? true;
  if (!on && !ctx) return; // nothing to silence yet; don't create an AudioContext before a gesture
  const c = ensure();
  if (c.state === "suspended") void c.resume();
  const vol = opts.volume ?? 0.6;
  master!.gain.setTargetAtTime(on ? vol * 0.8 : 0, c.currentTime, 0.3);
  ambienceBus!.gain.setTargetAtTime(opts.ambience === false ? 0 : 1, c.currentTime, 0.3);
}

const PITCH: Record<string, number> = { squash: 330, sway: 220, hop: 520, launch: 140, spin: 440, punch: 180, glow: 660, press: 300, jiggle: 380 };

export function sfx(kind: string) {
  if (!enabled || !effectsOn || !ctx || !master) return;
  const t = ctx.currentTime;
  const o = ctx.createOscillator(); const g = ctx.createGain();
  o.type = kind === "glow" ? "sine" : "triangle";
  const f = PITCH[kind] ?? 300;
  o.frequency.setValueAtTime(f * 1.6, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.12);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.25, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
  o.connect(g).connect(master); o.start(t); o.stop(t + 0.4);
}

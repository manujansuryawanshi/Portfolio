"use client";
// About page interactive piece: a character-select card, like the champion select in Torii Clash.
// The card tilts toward the pointer with a holographic sheen. Tap (or press Enter) to flip it
// and see the "special moves": what I bring to a team.
import { useEffect, useRef, useState } from "react";
import { glassClass as g, cx } from "@/ui/Glass";
import s from "./about.module.css";

const stats = [
  { label: "XR design", value: 92 },
  { label: "3D art", value: 88 },
  { label: "Game design", value: 90 },
  { label: "Storytelling", value: 84 },
];

const moves = [
  { key: "A", name: "Feel it in the body", text: "Grab, pull, punch: one action carries the whole experience." },
  { key: "B", name: "Build it in engine", text: "Prototype in Unity or Unreal the same week the idea lands." },
  { key: "X", name: "Model the world", text: "Blender to game-ready, within the poly budget." },
  { key: "Y", name: "Tell an old story", text: "Indian myth and craft, retold so you can play them." },
];

export function PlayerCard({ src, alt }: { src: string; alt: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [flipped, setFlipped] = useState(false);

  useEffect(() => {
    const el = ref.current; if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return; // touch: tap flips, no tilt fighting the scroll
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const r = el.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        el.style.setProperty("--rx", `${((0.5 - y) * 14).toFixed(2)}deg`);
        el.style.setProperty("--ry", `${((x - 0.5) * 18).toFixed(2)}deg`);
        el.style.setProperty("--hx", `${(x * 100).toFixed(1)}%`);
        el.style.setProperty("--hy", `${(y * 100).toFixed(1)}%`);
        el.dataset.tilt = "1";
      });
    };
    const leave = () => { cancelAnimationFrame(raf); el.style.setProperty("--rx", "0deg"); el.style.setProperty("--ry", "0deg"); delete el.dataset.tilt; };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerleave", leave);
    return () => { cancelAnimationFrame(raf); el.removeEventListener("pointermove", move); el.removeEventListener("pointerleave", leave); };
  }, []);

  return (
    <div className={s.cardWrap}>
      <div ref={ref} className={s.tilt}>
        <button type="button" className={s.card} data-flipped={flipped || undefined} onClick={() => setFlipped((f) => !f)}
          aria-pressed={flipped} aria-label={flipped ? "Show the player card front" : "Flip the card to see my special moves"}>
          {/* front */}
          <span className={cx(g.glass, s.face, s.front)} data-lg>
            <span className={s.shot}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={src} alt={alt} className={s.photo} />
              <span className={s.holo} aria-hidden />
              <span className={s.p1} aria-hidden><i className={s.live} /> Player 1</span>
              <span className={s.ready} aria-hidden>Ready</span>
            </span>
            <span className={s.plate}>
              <span className={s.cardName}>Manujan</span>
              <span className={s.cardClass}>XR designer · 3D generalist · Game design</span>
            </span>
            <span className={s.stats}>
              {stats.map((st) => (
                <span key={st.label} className={s.stat}>
                  <span className={s.statLabel}>{st.label}</span>
                  <span className={s.bar}><i style={{ width: `${st.value}%` }} /></span>
                </span>
              ))}
            </span>
          </span>
          {/* back */}
          <span className={cx(g.glass, s.face, s.back)} data-lg aria-hidden={!flipped}>
            <span className={s.backTitle}>Special moves</span>
            {moves.map((m) => (
              <span key={m.key} className={s.move}>
                <span className={s.key} data-k={m.key}>{m.key}</span>
                <span><strong>{m.name}</strong><span>{m.text}</span></span>
              </span>
            ))}
            <span className={s.combo}>Combo: all four, one project. See Torii Clash.</span>
          </span>
        </button>
      </div>
      <span className={s.frameHint} aria-hidden>{flipped ? "Tap to flip back" : "Tap the card to see my special moves"}</span>
    </div>
  );
}

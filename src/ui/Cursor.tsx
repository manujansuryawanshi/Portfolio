"use client";
// Cat cursor for mouse and trackpad users: a round liquid-glass cat (dark glass body, iridescent rim,
// pastel glow at the bottom) that trails just below-right of the pointer, with a tiny dot sitting
// exactly on the pointer (the real hotspot), so the cat never hides what you are about to click.
// The cat leans into the direction you move, blinks now and then, grows and smiles (^ ^) over
// anything clickable (links, buttons, and 3D landmarks, which set body cursor to "pointer"), and
// squishes when you press. Text fields keep the normal text cursor. Touch devices never see it,
// and it hides while the mouse is locked (the VR preview uses its gaze dot).
import { useEffect, useRef } from "react";
import s from "./cursor.module.css";

const CLICKABLE = "a, button, [role='button'], [role='radio'], [role='switch'], [role='tab'], label, select, summary, [data-cursor='hover']";
const TEXT = "input:not([type='range']):not([type='checkbox']):not([type='radio']), textarea, [contenteditable='true']";

// body + ears in a 48 x 44 box; also used as the clip-path of the frosted layer behind the drawing
const BODY = "M8 38C4 34 4 25 7 18L8.5 7.5L15.5 12.2C19.5 10.8 28.5 10.8 32.5 12.2L39.5 7.5L41 18C44 25 44 34 40 38C35 41.5 13 41.5 8 38Z";

export default function Cursor() {
  const dot = useRef<HTMLDivElement>(null);
  const cat = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!window.matchMedia("(pointer: fine)").matches) return;
    const root = document.documentElement;
    const d = dot.current!, c = cat.current!;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    root.classList.add("has-cursor");
    const at = { x: -100, y: -100 }, trail = { x: -100, y: -100 };
    let raf = 0, seen = false, lean = 0, overTarget: Element | null = null;

    const state = () => {
      const t = overTarget;
      const text = !!t?.closest(TEXT);
      const hot = !text && (!!t?.closest(CLICKABLE) || document.body.style.cursor === "pointer");
      root.dataset.cursor = document.pointerLockElement || !seen ? "hidden" : text ? "text" : hot ? "hot" : "";
    };
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      at.x = e.clientX; at.y = e.clientY;
      if (!seen) { trail.x = at.x; trail.y = at.y; seen = true; }
      overTarget = e.target as Element;
      state();
    };
    const tick = () => {
      const k = reduced ? 1 : 0.2;
      const dx = (at.x - trail.x) * k;
      trail.x += dx; trail.y += (at.y - trail.y) * k;
      // lean into the motion, settle back when still
      lean += ((reduced ? 0 : Math.max(-14, Math.min(14, dx * 1.6))) - lean) * 0.15;
      d.style.transform = `translate3d(${at.x}px, ${at.y}px, 0)`;
      c.style.transform = `translate3d(${trail.x}px, ${trail.y}px, 0) rotate(${lean.toFixed(2)}deg)`;
      raf = requestAnimationFrame(tick);
    };
    const down = () => root.toggleAttribute("data-cursor-down", true);
    const up = () => root.toggleAttribute("data-cursor-down", false);
    const leave = () => { seen = false; state(); };
    // 3D hover changes body cursor without a pointer move on the DOM target
    const watch = new MutationObserver(state);
    watch.observe(document.body, { attributes: true, attributeFilter: ["style"] });

    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerdown", down);
    window.addEventListener("pointerup", up);
    document.addEventListener("pointerlockchange", state);
    document.documentElement.addEventListener("mouseleave", leave);
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf); watch.disconnect();
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerdown", down);
      window.removeEventListener("pointerup", up);
      document.removeEventListener("pointerlockchange", state);
      document.documentElement.removeEventListener("mouseleave", leave);
      root.classList.remove("has-cursor"); delete root.dataset.cursor;
    };
  }, []);

  return (
    <>
      <div ref={cat} className={s.cat} aria-hidden>
        <div className={s.body}>
          <div className={s.frost} style={{ clipPath: `path("${BODY}")` }} />
          <svg viewBox="0 0 48 44" width="48" height="44" className={s.art}>
            <defs>
              <linearGradient id="cat-rim" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="#ffe3f4" />
                <stop offset="0.35" stopColor="#bfe9ff" />
                <stop offset="0.65" stopColor="#c7b8ff" />
                <stop offset="1" stopColor="#ffd9b0" />
              </linearGradient>
              <radialGradient id="cat-glow" cx="0.5" cy="1" r="0.75">
                <stop offset="0" stopColor="#ffd2b0" stopOpacity="0.95" />
                <stop offset="0.35" stopColor="#8fd8ff" stopOpacity="0.7" />
                <stop offset="0.75" stopColor="#5a5cff" stopOpacity="0.12" />
                <stop offset="1" stopColor="#000" stopOpacity="0" />
              </radialGradient>
              <linearGradient id="cat-floor" x1="0" x2="1">
                <stop offset="0" stopColor="#bfe9ff" stopOpacity="0" />
                <stop offset="0.5" stopColor="#ffffff" stopOpacity="0.9" />
                <stop offset="1" stopColor="#ffd9b0" stopOpacity="0" />
              </linearGradient>
            </defs>
            {/* whiskers */}
            <g stroke="#e9f6ff" strokeOpacity="0.75" strokeWidth="0.6" strokeLinecap="round" fill="none">
              <path d="M40 22.5L46.5 19.5M40.5 24.5L47.5 24M8 29L1.5 27.5M8 31L2 33" />
            </g>
            {/* body: dark glass, pastel glow rising from the bottom, iridescent rim */}
            <path d={BODY} fill="rgba(8,10,18,0.55)" />
            <path d={BODY} fill="url(#cat-glow)" />
            <path d="M9.6 10.5L14 13.4L10.4 16.4Z M38.4 10.5L34 13.4L37.6 16.4Z" fill="#ffc6e6" fillOpacity="0.55" />
            <path d={BODY} fill="none" stroke="url(#cat-rim)" strokeWidth="1.4" strokeLinejoin="round" />
            {/* face: open eyes normally, happy ^ ^ eyes over clickable things */}
            <g className={s.eyes} fill="#fff">
              <circle cx="18.5" cy="23" r="2" />
              <circle cx="29.5" cy="22.4" r="2" />
            </g>
            <g className={s.happy} stroke="#fff" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" fill="none">
              <path d="M16.6 23.6L18.5 21.6L20.4 23.6M27.6 23L29.5 21L31.4 23" />
            </g>
            <path d="M22.4 25.6q0.8 1.1 1.6 0q0.8 1.1 1.6 0" stroke="#fff" strokeWidth="0.8" strokeLinecap="round" fill="none" />
            {/* the glowing floor line it sits on */}
            <rect x="2" y="40.4" width="44" height="1" rx="0.5" fill="url(#cat-floor)" />
          </svg>
        </div>
      </div>
      <div ref={dot} className={s.dot} aria-hidden />
    </>
  );
}

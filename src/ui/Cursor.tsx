"use client";
// Circular cursor for mouse and trackpad users: a small dot that sits on the pointer and a ring that
// trails it. Over anything clickable (links, buttons, and 3D landmarks, which set body cursor to
// "pointer") the ring grows; pressing squeezes it. Text fields keep the normal text cursor.
// Touch devices never see it, and it hides while the mouse is locked (VR preview uses its gaze dot).
import { useEffect, useRef } from "react";
import s from "./cursor.module.css";

const CLICKABLE = "a, button, [role='button'], [role='radio'], [role='switch'], [role='tab'], label, select, summary, [data-cursor='hover']";
const TEXT = "input:not([type='range']):not([type='checkbox']):not([type='radio']), textarea, [contenteditable='true']";

export default function Cursor() {
  const dot = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!window.matchMedia("(pointer: fine)").matches) return;
    const root = document.documentElement;
    const d = dot.current!, r = ring.current!;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    root.classList.add("has-cursor");
    const at = { x: -100, y: -100 }, trail = { x: -100, y: -100 };
    let raf = 0, seen = false, overTarget: Element | null = null;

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
      const k = reduced ? 1 : 0.22;
      trail.x += (at.x - trail.x) * k; trail.y += (at.y - trail.y) * k;
      d.style.transform = `translate3d(${at.x}px, ${at.y}px, 0)`;
      r.style.transform = `translate3d(${trail.x}px, ${trail.y}px, 0)`;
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
      <div ref={ring} className={s.ring} aria-hidden />
      <div ref={dot} className={s.dot} aria-hidden />
    </>
  );
}

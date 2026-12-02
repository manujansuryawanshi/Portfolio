"use client";
// About page interactive piece: the photo sits behind a camera viewfinder.
// Move the pointer (or drag a finger) to pull focus; everything outside the focus circle goes soft,
// the same miniature depth of field the island uses.
import { useEffect, useRef } from "react";
import { glassClass as g, cx } from "@/ui/Glass";
import s from "./about.module.css";

export function FocusFrame({ src, alt }: { src: string; alt: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const readout = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = ref.current; if (!el) return;
    let raf = 0;
    const set = (x: number, y: number) => {
      el.style.setProperty("--fx", `${(x * 100).toFixed(1)}%`);
      el.style.setProperty("--fy", `${(y * 100).toFixed(1)}%`);
      // nearer the bottom of the frame reads as nearer the lens
      if (readout.current) readout.current.textContent = `Focus ${(0.8 + (1 - y) * 6).toFixed(1)} m`;
    };
    const move = (e: PointerEvent) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const r = el.getBoundingClientRect();
        set(Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)));
        el.dataset.hunting = "1";
      });
    };
    const leave = () => { set(0.47, 0.29); delete el.dataset.hunting; }; // back on the face
    leave();
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerleave", leave);
    return () => { cancelAnimationFrame(raf); el.removeEventListener("pointermove", move); el.removeEventListener("pointerleave", leave); };
  }, []);

  return (
    <div ref={ref} className={cx(g.glass, s.frame)} data-lg>
      <div className={s.shot}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt={alt} className={s.sharp} />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt="" aria-hidden className={s.soft} />
        <span className={s.reticle} aria-hidden />
        <span className={cx(s.corner, s.cTL)} aria-hidden /><span className={cx(s.corner, s.cTR)} aria-hidden />
        <span className={cx(s.corner, s.cBL)} aria-hidden /><span className={cx(s.corner, s.cBR)} aria-hidden />
        <span className={s.hudTop} aria-hidden><i className={s.live} /> AF-C</span>
        <span className={s.hudBottom} aria-hidden ref={readout}>Focus 2.4 m</span>
      </div>
      <span className={s.frameHint} aria-hidden>Move to pull focus</span>
    </div>
  );
}

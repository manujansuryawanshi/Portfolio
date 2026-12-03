"use client";
// Interactive pieces of the case-study page: scroll reveals, pointer-tilt media frame, gallery lightbox.
import { useEffect, useRef, useState, type ReactNode } from "react";
import type { Media } from "@/data/projects";
import { GlassIconButton, Icon, glassClass as g, cx } from "@/ui/Glass";
import s from "./case.module.css";

/** fades and un-blurs its children as they scroll into view */
export function Reveal({ children, className, delay = 0, as: Tag = "div" }:
  { children: ReactNode; className?: string; delay?: number; as?: "div" | "section" | "figure" }) {
  const ref = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setShown(true); io.disconnect(); } }, { rootMargin: "0px 0px -8% 0px", threshold: 0.12 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return <Tag ref={ref as never} className={cx(s.reveal, shown && s.revealed, className)} style={{ transitionDelay: `${delay}ms` }}>{children}</Tag>;
}

/** glass frame that tilts toward the pointer, like a phone held in the hand */
export function TiltFrame({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current; if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    const move = (e: PointerEvent) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const r = el.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
        el.style.setProperty("--rx", `${(-y * 6).toFixed(2)}deg`);
        el.style.setProperty("--ry", `${(x * 8).toFixed(2)}deg`);
        el.style.setProperty("--gx", `${(x + 0.5) * 100}%`);
        el.style.setProperty("--gy", `${(y + 0.5) * 100}%`);
      });
    };
    const leave = () => { el.style.setProperty("--rx", "0deg"); el.style.setProperty("--ry", "0deg"); };
    window.addEventListener("pointermove", move, { passive: true });
    el.addEventListener("pointerleave", leave);
    return () => { window.removeEventListener("pointermove", move); el.removeEventListener("pointerleave", leave); };
  }, []);
  return <div ref={ref} className={cx(s.tilt, className)}>{children}</div>;
}

/** YouTube facade: a thumbnail and play button; the real player loads only on click */
export function YouTubeLite({ id, title }: { id: string; title: string }) {
  const [on, setOn] = useState(false);
  return (
    <div className={cx(g.glass, s.yt)} data-lg>
      {on
        ? <iframe src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`} title={title} allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowFullScreen />
        : (
          <button className={s.ytBtn} onClick={() => setOn(true)} aria-label={`Play ${title}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`https://i.ytimg.com/vi/${id}/hqdefault.jpg`} alt="" loading="lazy" />
            <span className={s.ytPlay} aria-hidden>{Icon.play}</span>
          </button>
        )}
    </div>
  );
}

/** masonry gallery; clicking an item opens a glass lightbox with arrows and Esc */
export function Gallery({ items }: { items: Media[] }) {
  const [open, setOpen] = useState<number | null>(null);
  const [closing, setClosing] = useState(false);
  const close = () => { setClosing(true); setTimeout(() => { setOpen(null); setClosing(false); }, 280); };
  useEffect(() => {
    if (open === null) return;
    const k = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      if (e.key === "ArrowRight") setOpen((i) => (i === null ? i : (i + 1) % items.length));
      if (e.key === "ArrowLeft") setOpen((i) => (i === null ? i : (i - 1 + items.length) % items.length));
    };
    window.addEventListener("keydown", k);
    document.documentElement.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", k); document.documentElement.style.overflow = ""; };
  }, [open, items.length]);
  const cur = open !== null ? items[open] : null;
  return (
    <>
      <div className={s.masonry}>
        {items.map((m, i) => (
          <Reveal key={m.src} as="figure" delay={(i % 3) * 80} className={cx(s.shot, m.kind === "image" && m.wide && s.shotWide)}>
            <button className={cx(g.glass, s.shotFrame)} data-lg onClick={() => setOpen(i)} aria-label={`Open ${m.alt}`}>
              {m.kind === "video"
                ? <video src={m.src} poster={m.poster} autoPlay muted loop playsInline aria-hidden />
                // eslint-disable-next-line @next/next/no-img-element
                : <img src={m.src} alt="" loading="lazy" />}
            </button>
            <figcaption>{m.alt}</figcaption>
          </Reveal>
        ))}
      </div>
      {cur && (
        <div className={s.lightbox} data-state={closing ? "closed" : "open"} role="dialog" aria-modal aria-label={cur.alt} onClick={close}>
          <div className={cx(g.glass, g.regular, s.lightboxFrame)} data-lg onClick={(e) => e.stopPropagation()}>
            {cur.kind === "video"
              ? <video src={cur.src} poster={cur.poster} autoPlay muted loop playsInline controls />
              // eslint-disable-next-line @next/next/no-img-element
              : <img src={cur.src} alt={cur.alt} />}
            <div className={s.lightboxBar}>
              <span>{cur.alt}</span>
              <span className={s.lightboxCount}>{open! + 1} / {items.length}</span>
              <GlassIconButton label="Previous image" onClick={() => setOpen((i) => (i! - 1 + items.length) % items.length)}>{Icon.prev}</GlassIconButton>
              <GlassIconButton label="Next image" onClick={() => setOpen((i) => (i! + 1) % items.length)}>{Icon.next}</GlassIconButton>
              <GlassIconButton label="Close" onClick={close}>{Icon.close}</GlassIconButton>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

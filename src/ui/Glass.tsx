"use client";
// Liquid Glass primitives. Compose every screen from these so the look stays consistent.
import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState, type ComponentPropsWithoutRef, type ReactNode } from "react";
import s from "./glass.module.css";

import { cx } from "./cx";
import { island } from "@/state/store";

/* ------------------------------------------------------------------
   Provider: mount once in the root layout.
   - SVG lens filter used by backdrop-filter in Chromium (edge refraction)
   - pointer-following specular highlight on every .glass element
------------------------------------------------------------------- */
const LENS_MAP =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='100' height='100' preserveAspectRatio='none'>
<defs>
<linearGradient id='x' x1='0' x2='1' y1='0' y2='0'><stop offset='0' stop-color='#000'/><stop offset='0.14' stop-color='#800000'/><stop offset='0.86' stop-color='#800000'/><stop offset='1' stop-color='#f00'/></linearGradient>
<linearGradient id='y' x1='0' x2='0' y1='0' y2='1'><stop offset='0' stop-color='#000'/><stop offset='0.18' stop-color='#008000'/><stop offset='0.82' stop-color='#008000'/><stop offset='1' stop-color='#0f0'/></linearGradient>
</defs>
<rect width='100' height='100' fill='url(#x)'/><rect width='100' height='100' fill='url(#y)' style='mix-blend-mode:screen'/></svg>`);

export function LiquidGlassProvider() {
  useEffect(() => {
    island.loadSettings(); // applies the saved glass style and colour theme to <html>
    // Chromium-based browsers (Chrome, Edge, Opera, Arc) render SVG filters inside backdrop-filter
    if (/Chrome\/|Chromium\//.test(navigator.userAgent)) document.documentElement.classList.add("lg-refract");
    let raf = 0;
    const move = (e: PointerEvent) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const el = (e.target as HTMLElement)?.closest?.("[data-lg]") as HTMLElement | null;
        if (!el) return;
        const r = el.getBoundingClientRect();
        el.style.setProperty("--mx", `${e.clientX - r.left}px`);
        el.style.setProperty("--my", `${e.clientY - r.top}px`);
      });
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => window.removeEventListener("pointermove", move);
  }, []);
  return (
    <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden focusable="false">
      <filter id="lg-lens" x="0%" y="0%" width="100%" height="100%" colorInterpolationFilters="sRGB">
        <feImage href={LENS_MAP} x="0" y="0" width="100%" height="100%" preserveAspectRatio="none" result="map" />
        <feDisplacementMap in="SourceGraphic" in2="map" scale="22" xChannelSelector="R" yChannelSelector="G" />
      </filter>
      {/* print style: icons look drawn with a pen, the cursor looks cut from paper */}
      <filter id="hand-ink" x="-10%" y="-10%" width="120%" height="120%">
        <feTurbulence type="fractalNoise" baseFrequency="0.09" numOctaves="2" seed="4" result="n" />
        <feDisplacementMap in="SourceGraphic" in2="n" scale="1.6" xChannelSelector="R" yChannelSelector="G" />
      </filter>
      <filter id="paper-edge" x="-15%" y="-15%" width="130%" height="130%">
        <feTurbulence type="fractalNoise" baseFrequency="0.5" numOctaves="2" seed="9" result="n" />
        <feDisplacementMap in="SourceGraphic" in2="n" scale="3" xChannelSelector="R" yChannelSelector="G" />
      </filter>
    </svg>
  );
}

/* ---------------- presence: keep things mounted while their exit animation plays ---------------- */
export function usePresence(show: boolean, exitMs = 300) {
  const [mounted, setMounted] = useState(show);
  const [closing, setClosing] = useState(false);
  if (show && !mounted) { setMounted(true); setClosing(false); }
  if (!show && mounted && !closing) setClosing(true);
  useEffect(() => {
    if (!closing) return;
    const t = setTimeout(() => { setMounted(false); setClosing(false); }, exitMs);
    return () => clearTimeout(t);
  }, [closing, exitMs]);
  return { mounted, state: closing ? "closed" : "open" } as const;
}

export function Presence({ show, children, className, exitMs = 300, ...p }:
  { show: boolean; children: ReactNode; exitMs?: number } & ComponentPropsWithoutRef<"div">) {
  const { mounted, state } = usePresence(show, exitMs);
  if (!mounted) return null;
  return <div data-state={state} className={className} {...p}>{children}</div>;
}

/* ---------------- surfaces ---------------- */
type PanelProps = ComponentPropsWithoutRef<"div"> & {
  variant?: "regular" | "clear"; dark?: boolean; enter?: boolean;
  as?: "div" | "aside" | "section" | "header" | "nav";
};
export function GlassPanel({ className, variant = "regular", dark, enter = true, as: Tag = "div", ...p }: PanelProps) {
  return <Tag data-lg className={cx(s.glass, variant === "regular" && s.regular, dark && s.dark, s.panel, enter && s.panelEnter, className)} {...p} />;
}

/* ---------------- buttons ---------------- */
type BtnProps = { variant?: "glass" | "primary"; size?: "md" | "sm"; children: ReactNode; className?: string };
const btnClass = (variant: string, size: string, className?: string) =>
  cx(s.glass, s.btn, variant === "primary" && s.primary, size === "sm" && s.sm, className);

export function GlassButton({ variant = "glass", size = "md", className, ...p }: BtnProps & ComponentPropsWithoutRef<"button">) {
  return <button data-lg className={btnClass(variant, size, className)} {...p} />;
}

export function GlassLink({ variant = "glass", size = "md", className, href, external, ...p }:
  BtnProps & { href: string; external?: boolean } & Omit<ComponentPropsWithoutRef<"a">, "href">) {
  const cls = btnClass(variant, size, className);
  return external
    ? <a data-lg className={cls} href={href} target="_blank" rel="noreferrer" {...p} />
    : <Link data-lg className={cls} href={href} {...p} />;
}

export function GlassIconButton({ label, on, className, children, ...p }:
  { label: string; on?: boolean; children: ReactNode } & ComponentPropsWithoutRef<"button">) {
  return (
    <button data-lg aria-label={label} title={label} aria-pressed={on} className={cx(s.glass, s.icon, on && s.iconOn, className)} {...p}>
      {children}
    </button>
  );
}

export function GlassChip({ className, ...p }: ComponentPropsWithoutRef<"span">) {
  return <span data-lg className={cx(s.glass, s.chip, className)} {...p} />;
}

export function GlassRail({ className, ...p }: ComponentPropsWithoutRef<"div">) {
  return <div data-lg className={cx(s.glass, s.rail, className)} {...p} />;
}

/* ---------------- tab bar with sliding lens ---------------- */
export type Tab = { id: string; label: string; icon: ReactNode };
export function GlassTabBar({ tabs, active, onSelect, label = "Main" }:
  { tabs: Tab[]; active: string | null; onSelect: (id: string) => void; label?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [lens, setLens] = useState<{ left: number; width: number } | null>(null);
  const lensRef = useRef<HTMLSpanElement>(null);
  const first = useRef(true);
  useLayoutEffect(() => {
    const el = ref.current?.querySelector<HTMLElement>(`[data-tab="${active}"]`);
    const measure = () => setLens(el ? { left: el.offsetLeft, width: el.offsetWidth } : null);
    measure();
    // liquid stretch while the lens slides to the new tab (skipped on first paint)
    if (!first.current && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      lensRef.current?.animate(
        [{ transform: "scale(1,1)" }, { transform: "scale(1.22,0.84)", offset: 0.3 }, { transform: "scale(0.97,1.04)", offset: 0.65 }, { transform: "scale(1,1)" }],
        { duration: 560, easing: "cubic-bezier(0.22, 1, 0.36, 1)" });
    }
    first.current = false;
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [active, tabs.length]);
  return (
    <nav data-lg ref={ref} className={cx(s.glass, s.tabbar)} aria-label={label}>
      <span ref={lensRef} className={s.lens} style={{ left: lens?.left ?? 0, width: lens?.width ?? 0, opacity: lens ? 1 : 0 }} aria-hidden />
      {tabs.map((t) => (
        <button key={t.id} data-tab={t.id} className={cx(s.tab, active === t.id && s.tabOn)} aria-current={active === t.id ? "page" : undefined} onClick={() => onSelect(t.id)}>
          {t.icon}<span>{t.label}</span>
        </button>
      ))}
    </nav>
  );
}

/* ---------------- iOS-style controls ---------------- */
export function GlassToggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button role="switch" aria-checked={checked} aria-label={label} className={s.switch} onClick={() => onChange(!checked)}>
      <i />
    </button>
  );
}

export function GlassSegmented<T extends string>({ options, value, onChange, label }:
  { options: { value: T; label: string }[]; value: T; onChange: (v: T) => void; label: string }) {
  const i = Math.max(0, options.findIndex((o) => o.value === value));
  return (
    <div className={s.segmented} role="radiogroup" aria-label={label}>
      <span className={s.segThumb} style={{ left: `calc(2px + ${i} * (100% - 4px) / ${options.length})`, width: `calc((100% - 4px) / ${options.length})` }} aria-hidden />
      {options.map((o) => (
        <button key={o.value} role="radio" aria-checked={o.value === value} className={s.segment} onClick={() => onChange(o.value)}>{o.label}</button>
      ))}
    </div>
  );
}

export function GlassSlider({ value, onChange, label, min = 0, max = 1, step = 0.01, disabled }:
  { value: number; onChange: (v: number) => void; label: string; min?: number; max?: number; step?: number; disabled?: boolean }) {
  const pct = ((value - min) / (max - min)) * 100;
  return (
    <input type="range" className={s.slider} aria-label={label} min={min} max={max} step={step} value={value} disabled={disabled}
      style={{ ["--v" as string]: `${pct}%`, opacity: disabled ? 0.4 : 1 }}
      onChange={(e) => onChange(Number(e.target.value))} />
  );
}

export function GlassGroup({ label, children }: { label?: string; children: ReactNode }) {
  return (
    <div>
      {label && <p className={s.groupLabel}>{label}</p>}
      <div className={s.group}>{children}</div>
    </div>
  );
}

export function GlassRow({ label, hint, children }: { label: string; hint?: string; children?: ReactNode }) {
  return (
    <div className={s.row}>
      <span className={s.rowLabel}>{label}{hint && <small>{hint}</small>}</span>
      {children}
    </div>
  );
}

export const glassClass = s;
export { cx };

export { Icon } from "./icons";

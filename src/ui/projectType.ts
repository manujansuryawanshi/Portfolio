// Per-project title typography. Each display face has different proportions, so `scale`
// normalises their optical size and the rest tunes them to sit well on glass.
// Server and client safe (no "use client").
import type { CSSProperties } from "react";

type TitleType = { family: string; scale: number; tracking: string; weight: number; transform?: "uppercase" | "none"; lineHeight?: number };

const TYPES: Record<string, TitleType> = {
  "torii-clash": { family: "var(--ft-torii)", scale: 0.86, tracking: "-0.01em", weight: 400, transform: "uppercase", lineHeight: 0.98 },
  "sunken-refuge": { family: "var(--ft-sunken)", scale: 0.8, tracking: "0.02em", weight: 700, lineHeight: 1.02 },
  "tiny-tracks": { family: "var(--ft-tracks)", scale: 1.02, tracking: "0", weight: 400, lineHeight: 0.95 },
  "warli-seasons": { family: "var(--ft-warli)", scale: 1.32, tracking: "0.02em", weight: 700, lineHeight: 0.9 },
  "samudra-manthan": { family: "var(--ft-samudra)", scale: 0.98, tracking: "-0.005em", weight: 400, lineHeight: 0.98 },
  "stellar-exploration": { family: "var(--ft-stellar)", scale: 0.66, tracking: "0.04em", weight: 400, transform: "uppercase", lineHeight: 1.08 },
  "nebula": { family: "var(--ft-nebula)", scale: 0.86, tracking: "-0.02em", weight: 700, lineHeight: 0.98 },
  "asset-vault": { family: "var(--ft-vault)", scale: 1.08, tracking: "0.01em", weight: 800, transform: "uppercase", lineHeight: 0.92 },
};

/** inline style for a project title at a given base size (rem) */
export function titleStyle(slug: string, baseRem: number): CSSProperties {
  const t = TYPES[slug];
  if (!t) return { fontSize: `${baseRem}rem` };
  return {
    fontFamily: `${t.family}, var(--font-ui)`,
    fontSize: `${(baseRem * t.scale).toFixed(3)}rem`,
    letterSpacing: t.tracking,
    fontWeight: t.weight,
    textTransform: t.transform ?? "none",
    lineHeight: t.lineHeight ?? 1,
  };
}

/** same, but with a fluid clamp() size for big hero titles */
export function heroTitleStyle(slug: string, minRem: number, vw: number, maxRem: number): CSSProperties {
  const t = TYPES[slug];
  const k = t?.scale ?? 1;
  return { ...titleStyle(slug, 1), fontSize: `clamp(${(minRem * k).toFixed(2)}rem, ${(vw * k).toFixed(2)}vw, ${(maxRem * k).toFixed(2)}rem)` };
}

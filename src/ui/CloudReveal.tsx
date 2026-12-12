"use client";
// Cloud reveal at the very start of the boat ride: the screen opens on a bank of painted clouds that
// part left and right and thin out, uncovering the sea and the boat. The clouds are brush-painted
// sprites made by scripts/paint-clouds.mjs. About 3 s, then it unmounts itself. Skipped with reduced motion.
import { useEffect, useState } from "react";
import s from "./cloudReveal.module.css";

// [left %, top %, size vw, side]: side -1 drifts left, 1 drifts right
const PUFFS: [number, number, number, -1 | 1][] = [
  [-10, -8, 62, -1], [8, 30, 58, -1], [-6, 58, 66, -1], [22, 70, 48, -1], [18, -12, 46, -1],
  [48, -10, 60, 1], [56, 26, 64, 1], [40, 52, 58, 1], [62, 66, 56, 1], [34, 16, 50, 1],
];

/** start downloading the cloud sprites while the island loads, so the reveal never opens on empty sky */
export function preloadClouds() {
  for (let i = 0; i < 4; i++) { const im = new Image(); im.src = `/media/clouds/cloud-${i}.webp`; }
}

export default function CloudReveal() {
  // only ever mounted on the client (the intro starts after the island has loaded)
  const [done, setDone] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  useEffect(() => {
    if (done) return;
    const t = setTimeout(() => setDone(true), 3400);
    return () => clearTimeout(t);
  }, [done]);
  if (done) return null;
  return (
    <div className={s.bank} aria-hidden>
      {PUFFS.map(([x, y, size, side], i) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={i}
          src={`/media/clouds/cloud-${i % 4}.webp`}
          alt=""
          className={s.puff}
          style={{
            left: `${x}%`, top: `${y}%`, width: `${size * 1.25}vw`,
            ["--flip" as string]: i % 2 ? -1 : 1,
            ["--dx" as string]: `${side * (38 + (i % 3) * 10)}vw`,
            ["--dy" as string]: `${(i % 2 ? -1 : 1) * 6}vh`,
            animationDelay: `${(i % 5) * 60}ms`,
          }}
        />
      ))}
    </div>
  );
}

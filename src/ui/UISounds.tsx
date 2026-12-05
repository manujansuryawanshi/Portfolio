"use client";
// UI sounds for every page, wired in one place so no button needs its own sound code:
// - press on anything clickable: wooden tap (switches, tabs, checkboxes and radios: a short snap instead)
// - pointer reaches something clickable (DOM or a 3D landmark): a very soft tick, at most every 90 ms
// - a sheet opens or closes, the camera flies to a project, a landmark is discovered, all are found
// Clips decode once the page is idle; the speakers unlock on the first press (browser autoplay rules). Settings (sound, click sounds, volume) are
// checked each time inside uiSound(). Touch devices get taps but no hover ticks.
import { useEffect } from "react";
import { island } from "@/state/store";
import { loadUISounds, uiSound, unlockAudio } from "@/world/audio";

const CLICKABLE = "a[href], button, [role='button'], [role='radio'], [role='switch'], [role='tab'], [role='checkbox'], [role='menuitem'], label, select, summary, input[type='checkbox'], input[type='radio'], [data-cursor='hover']";
const TOGGLE = "[role='switch'], [role='radio'], [role='tab'], [role='checkbox'], input[type='checkbox'], input[type='radio']";

function target(e: Event) {
  const el = (e.target as Element | null)?.closest?.(CLICKABLE);
  if (!el || el.closest("[disabled], [aria-disabled='true'], [data-sound='off']")) return null;
  return el;
}

export default function UISounds() {
  useEffect(() => {
    // other pages never mount the island, so load the saved settings here too
    island.loadSettings();
    const idle = window.requestIdleCallback ?? ((f: () => void) => window.setTimeout(f, 800));
    idle(() => loadUISounds());
    let lastHover: Element | null = null, lastHoverAt = 0;
    const hover = (el: Element | null) => {
      if (!el || el === lastHover) return;
      lastHover = el;
      const now = performance.now();
      if (now - lastHoverAt < 90) return;
      lastHoverAt = now;
      uiSound("hover");
    };

    const down = (e: PointerEvent) => {
      unlockAudio();
      if (e.button !== 0) return;
      const el = target(e);
      if (el) uiSound(el.matches(TOGGLE) || el.closest(TOGGLE) ? "toggle" : "tap");
    };
    // keyboard presses (Enter / Space) fire click with detail 0 and no pointerdown
    const click = (e: MouseEvent) => {
      if (e.detail !== 0) return;
      const el = target(e);
      if (el) uiSound(el.matches(TOGGLE) ? "toggle" : "tap");
    };
    const key = () => unlockAudio();
    const over = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const el = target(e);
      if (el) hover(el); else lastHover = null;
    };
    // 3D hover sets body cursor to "pointer"
    const body = new MutationObserver(() => {
      if (document.body.style.cursor === "pointer") hover(document.body); else if (lastHover === document.body) lastHover = null;
    });
    body.observe(document.body, { attributes: true, attributeFilter: ["style"] });

    // state changes: sheets, camera trips, discoveries
    let prev = island.get();
    const unsub = island.subscribe(() => {
      const s = island.get(), p = prev;
      prev = s;
      if (s.overlay !== p.overlay) uiSound(s.overlay ? "open" : "close");
      if (s.focus !== p.focus) {
        if (s.focus) uiSound("whoosh", { gain: p.focus ? 0.8 : 1 });
        else if (!s.overlay) uiSound("close");
      }
      if (p.phase === "welcome" && s.phase === "hub") uiSound("whoosh");
      if (s.toasts.length > p.toasts.length) {
        const t = s.toasts[s.toasts.length - 1];
        if (t.kind === "reward") uiSound("reward");
        else if (t.kind === "discover") uiSound("discover");
        else uiSound("open", { gain: 0.6 });
      }
    });

    window.addEventListener("pointerdown", down, true);
    window.addEventListener("click", click, true);
    window.addEventListener("keydown", key, true);
    window.addEventListener("pointerover", over, { passive: true });
    return () => {
      unsub(); body.disconnect();
      window.removeEventListener("pointerdown", down, true);
      window.removeEventListener("click", click, true);
      window.removeEventListener("keydown", key, true);
      window.removeEventListener("pointerover", over);
    };
  }, []);
  return null;
}

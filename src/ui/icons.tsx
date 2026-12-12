// Icon set (SF Symbols-like strokes). No "use client": usable from server and client components.
import type { ReactNode } from "react";

/* ---------------- icon set (SF Symbols-like strokes, 24px grid) ---------------- */
const I = (d: ReactNode) => (
  <svg className="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>{d}</svg>
);
export const Icon = {
  close: I(<path d="M6.5 6.5l11 11M17.5 6.5l-11 11" />),
  prev: I(<path d="M14.5 5.5L8 12l6.5 6.5" />),
  next: I(<path d="M9.5 5.5L16 12l-6.5 6.5" />),
  grid: I(<><rect x="4" y="4" width="7" height="7" rx="2" /><rect x="13" y="4" width="7" height="7" rx="2" /><rect x="4" y="13" width="7" height="7" rx="2" /><rect x="13" y="13" width="7" height="7" rx="2" /></>),
  user: I(<><circle cx="12" cy="8" r="3.6" /><path d="M5 20c1.2-3.6 4-5.2 7-5.2s5.8 1.6 7 5.2" /></>),
  vr: I(<><path d="M3 9.5C3 8 4 7 5.5 7h13C20 7 21 8 21 9.5v5c0 1.5-1 2.5-2.5 2.5h-3l-2-2.4h-3L8.5 17h-3C4 17 3 16 3 14.5z" /><circle cx="8" cy="11.8" r="1.2" /><circle cx="16" cy="11.8" r="1.2" /></>),
  soundOn: I(<><path d="M4 10v4h4l5 4V6L8 10z" /><path d="M16.5 8.5a5 5 0 010 7M19 6a8.5 8.5 0 010 12" /></>),
  soundOff: I(<><path d="M4 10v4h4l5 4V6L8 10z" /><path d="M17 9.5l4.5 5M21.5 9.5l-4.5 5" /></>),
  play: I(<path d="M8 5.5v13l10-6.5z" />),
  external: I(<><path d="M14 4h6v6" /><path d="M20 4l-9 9" /><path d="M18 14v5a1 1 0 01-1 1H5a1 1 0 01-1-1V7a1 1 0 011-1h5" /></>),
  mail: I(<><rect x="3" y="5" width="18" height="14" rx="2.5" /><path d="M4 7l8 6 8-6" /></>),
  // a small island: one mound, one palm, a calm wave under it
  island: I(<><path d="M5 16c1.6-2.9 4.1-4.4 7-4.4s5.4 1.5 7 4.4" /><path d="M12.6 11.7c.2-2.4-.4-4.6-2-6.3" /><path d="M10.6 5.4c1.4-1.5 3.8-1.7 5.6-.4M10.6 5.4c-1.6-1-3.6-.8-4.9.6M10.6 5.4c2 .2 3.4 1.6 3.8 3.5" /><path d="M3.5 19.5c1.4 0 1.4-.9 2.9-.9s1.4.9 2.9.9 1.4-.9 2.9-.9 1.4.9 2.9.9 1.4-.9 2.9-.9 1.4.9 2.5.9" /></>),
  gear: I(<><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.6 1.6 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.6 1.6 0 00-1.8-.3 1.6 1.6 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.6 1.6 0 00-1-1.5 1.6 1.6 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.6 1.6 0 00.3-1.8 1.6 1.6 0 00-1.5-1H3a2 2 0 110-4h.1a1.6 1.6 0 001.5-1 1.6 1.6 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.6 1.6 0 001.8.3H9a1.6 1.6 0 001-1.5V3a2 2 0 114 0v.1a1.6 1.6 0 001 1.5 1.6 1.6 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.6 1.6 0 00-.3 1.8V9a1.6 1.6 0 001.5 1H21a2 2 0 110 4h-.1a1.6 1.6 0 00-1.5 1z" /></>),
  boat: I(<><path d="M3 16l1.5 3.5h15L21 16z" /><path d="M12 3v12" /><path d="M12 4l6 9h-6" /><path d="M11 6l-5 7h5" /></>),
  sun: I(<><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></>),
  moon: I(<path d="M20 14.5A8 8 0 019.5 4a8 8 0 1010.5 10.5z" />),
  download: I(<><path d="M12 4v11" /><path d="M7 10.5l5 5 5-5" /><path d="M5 20h14" /></>),
  doc: I(<><path d="M7 3h7l4 4v13a1 1 0 01-1 1H7a1 1 0 01-1-1V4a1 1 0 011-1z" /><path d="M14 3v4h4" /><path d="M9 12h6M9 16h6" /></>),
};

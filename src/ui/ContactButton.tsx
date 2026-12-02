"use client";
// "Get in touch" for pages outside the island: opens the same contact sheet in a glass overlay.
// The overlay is portalled to <body> so transformed page sections can't trap its fixed position.
import { useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { GlassButton, Presence, glassClass as g } from "./Glass";
import { ContactSheet, screenStyles as s } from "./screens";

export default function ContactButton({ children, size = "sm" }: { children: ReactNode; size?: "sm" | "md" }) {
  const [open, setOpen] = useState(false);
  const [used, setUsed] = useState(false); // portal only after the first click (no document during SSR)
  return (
    <>
      <GlassButton variant="primary" size={size} onClick={() => { setUsed(true); setOpen(true); }}>{children}</GlassButton>
      {used && createPortal(
        <Presence show={open}>
          <div className={g.backdrop} onClick={() => setOpen(false)} />
          <div className={s.overlay} onClick={(e) => { if (e.target === e.currentTarget) setOpen(false); }}>
            <ContactSheet onClose={() => setOpen(false)} />
          </div>
        </Presence>,
        document.body,
      )}
    </>
  );
}

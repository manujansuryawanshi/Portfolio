import type { Metadata, Viewport } from "next";
import { LiquidGlassProvider } from "@/ui/Glass";
import Cursor from "@/ui/Cursor";
import UISounds from "@/ui/UISounds";
import { fontVariables } from "./fonts";
import "@/ui/tokens.css";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Manujan Suryawanshi: games and immersive experiences", template: "%s | Manujan Suryawanshi" },
  description:
    "A living island portfolio. Every landmark is a project by Manujan Suryawanshi: body-tracked games, VR, AR and real-time 3D.",
};

export const viewport: Viewport = { themeColor: "#2ec4c9" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={fontVariables}>
      <body>
        <LiquidGlassProvider />
        {children}
        <Cursor />
        <UISounds />
      </body>
    </html>
  );
}

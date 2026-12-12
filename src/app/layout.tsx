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

export const viewport: Viewport = { themeColor: "#0c1114" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={fontVariables} data-glass="opaque" data-theme="marigold" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: `try{var s=JSON.parse(localStorage.getItem("island.settings.v2")||"{}");var d=document.documentElement;if(s.glass)d.dataset.glass=s.glass;if(s.theme&&s.theme!=="sky")d.dataset.theme=s.theme}catch(e){}` }} />
      </head>
      <body>
        <div className="site-backdrop" aria-hidden><i /></div>
        <LiquidGlassProvider />
        {children}
        <Cursor />
        <UISounds />
      </body>
    </html>
  );
}

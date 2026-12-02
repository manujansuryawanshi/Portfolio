import type { Metadata } from "next";
import KitView from "./KitView";

export const metadata: Metadata = { title: "UI kit", robots: { index: false } };

export default function KitPage() {
  return <KitView />;
}

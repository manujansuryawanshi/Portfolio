"use client";
// Living style guide: every Liquid Glass component in every state, over the island render.
// Open /kit while designing to check a change against the whole system at once.
import { useState } from "react";
import {
  GlassButton, GlassChip, GlassIconButton, GlassLink, GlassPanel, GlassRail, GlassTabBar, GlassToggle,
  GlassSegmented, GlassSlider, GlassGroup, GlassRow, Icon,
} from "@/ui/Glass";
import { Tooltip, ProjectPane, ProfileCard, ProjectGrid, LoadingPill, WelcomePanel, VRPrompt, SettingsPanel, NameBadge, DriveHUD } from "@/ui/screens";
import k from "./kit.module.css";

const swatches = [
  ["--tint", "#0a84ff"], ["--green", "#30d158"], ["--orange", "#ff9f0a"], ["--red", "#ff453a"],
  ["--sea", "#2ec4c9"], ["--sand", "#f2d7a6"], ["--ink", "#10323a"],
];

export default function KitView() {
  const [tab, setTab] = useState("island");
  const [on, setOn] = useState(true);
  const [seg, setSeg] = useState<"day" | "sunset" | "night">("day");
  const [v, setV] = useState(0.6);
  return (
    <main className={k.page}>
      <NameBadge />
      <section className={k.intro}>
        <h1 className={k.h1}>Liquid Glass kit</h1>
        <p>Every component on the site. Edit <code>src/ui/tokens.css</code> to restyle all of them at once.</p>
      </section>

      <Block title="Tokens">
        <div className={k.row}>
          {swatches.map(([n, c]) => (
            <div key={n} className={k.swatch}><i style={{ background: c }} /><span>{n}</span><small>{c}</small></div>
          ))}
        </div>
        <div className={k.type}>
          <p className={k.d1}>Large Title, 34</p>
          <p className={k.b1}>Body, 17. San Francisco on Apple devices, Inter elsewhere.</p>
        </div>
      </Block>

      <Block title="Controls">
        <div className={k.row}>
          <GlassButton variant="primary">Tinted button</GlassButton>
          <GlassButton>Glass button</GlassButton>
          <GlassButton size="sm">Small</GlassButton>
          <GlassButton disabled>Disabled</GlassButton>
          <GlassLink href="/projects">Glass link</GlassLink>
        </div>
        <div className={k.row}>
          <GlassIconButton label="Close">{Icon.close}</GlassIconButton>
          <GlassIconButton label="Previous">{Icon.prev}</GlassIconButton>
          <GlassIconButton label="Next">{Icon.next}</GlassIconButton>
          <GlassIconButton label="VR" on>{Icon.vr}</GlassIconButton>
          <GlassIconButton label="Settings">{Icon.gear}</GlassIconButton>
          <GlassRail><GlassButton size="sm" aria-pressed>Grouped</GlassButton><GlassButton size="sm">Capsule</GlassButton></GlassRail>
          <GlassChip>Chip</GlassChip><GlassChip>Unity 6.6</GlassChip>
        </div>
        <div className={k.row}>
          <GlassTabBar active={tab} onSelect={setTab} tabs={[
            { id: "island", label: "Island", icon: Icon.island }, { id: "projects", label: "Projects", icon: Icon.grid },
            { id: "profile", label: "Profile", icon: Icon.user }, { id: "settings", label: "Settings", icon: Icon.gear },
          ]} />
        </div>
        <div className={k.controls}>
          <GlassGroup label="Grouped list">
            <GlassRow label="Switch"><GlassToggle label="Switch" checked={on} onChange={setOn} /></GlassRow>
            <GlassRow label="Segmented"><GlassSegmented label="Segmented" value={seg} onChange={setSeg} options={[{ value: "day", label: "Day" }, { value: "sunset", label: "Sunset" }, { value: "night", label: "Night" }]} /></GlassRow>
            <GlassRow label="Slider"><div style={{ width: "10rem" }}><GlassSlider label="Slider" value={v} onChange={setV} /></div></GlassRow>
          </GlassGroup>
        </div>
      </Block>

      <Block title="Screens">
        <div className={k.screens}>
          <div className={k.cell}><span className={k.label}>Loading</span><LoadingPill progress={0.62} /></div>
          <div className={k.cell}><span className={k.label}>Hover tooltip</span><div style={{ paddingTop: "7rem", paddingLeft: "9rem" }}><Tooltip slug="torii-clash" /></div></div>
          <div className={k.cellWide}><span className={k.label}>Welcome</span><WelcomePanel onEnter={() => {}} /></div>
          <div className={k.cellWide}><span className={k.label}>Project pane</span><ProjectPane slug="stellar-exploration" /></div>
          <div className={k.cell}><span className={k.label}>Profile</span><ProfileCard /></div>
          <div className={k.cell}><span className={k.label}>Settings</span><SettingsPanel /></div>
          <div className={k.cell}><span className={k.label}>VR prompt</span><VRPrompt supported={false} onEnter={() => {}} onPreview={() => {}} /></div>
          <div className={k.cell}><span className={k.label}>Driving HUD</span><div className={k.hudWrap}><DriveHUD /></div></div>
          <div className={k.cellFull}><span className={k.label}>Projects</span><ProjectGrid /></div>
        </div>
      </Block>
      <GlassPanel className={k.foot} enter={false}>Built from <code>src/ui/Glass.tsx</code> and <code>src/ui/screens.tsx</code>.</GlassPanel>
    </main>
  );
}

function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className={k.block}>
      <h2 className={k.h2}>{title}</h2>
      {children}
    </section>
  );
}

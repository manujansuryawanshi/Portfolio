"use client";
// Composite Liquid Glass screens. Each is self-contained and reads content from src/data.
import { projects, pilot, getProject, type Project } from "@/data/projects";
import { useEffect, useRef, useState, ViewTransition } from "react";
import Link from "next/link";
import { island, useIsland, TOTAL_DISCOVERABLE, type Quality, type TimeOfDay, type Toast, type GlassStyle, type ColorTheme, type Look } from "@/state/store";
import {
  GlassButton, GlassChip, GlassIconButton, GlassLink, GlassPanel, GlassTabBar, GlassToggle, GlassSegmented,
  GlassSlider, GlassGroup, GlassRow, Icon, glassClass as g, cx,
} from "./Glass";
import s from "./screens.module.css";
import { titleStyle } from "./projectType";

const thumb = (p: Project) => {
  const v = p.media.find((m) => m.kind === "video");
  if (v?.kind === "video") return v.poster;
  const i = p.media.find((m) => m.kind === "image");
  return i?.kind === "image" ? i.src : "";
};

/* ---------- identity badge (top left) ---------- */
export function NameBadge() {
  const visited = useIsland((x) => x.visited.length);
  return (
    <Link href="/about" data-lg className={cx(g.glass, s.badge)}
      aria-label={`About ${pilot.name}. ${visited} of ${TOTAL_DISCOVERABLE} landmarks explored`}>
      <span className={s.badgeAvatar} aria-hidden>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/media/me/portrait.webp" alt="" />
      </span>
      <span><strong>{pilot.name}</strong><span>{visited === 0 ? "Games and immersive experiences" : `${visited} of ${TOTAL_DISCOVERABLE} landmarks explored`}</span></span>
    </Link>
  );
}

/* ---------- bottom navigation: tab bar + trailing VR button ---------- */
export function BottomNav() {
  const overlay = useIsland((x) => x.overlay);
  const active = overlay === "grid" ? "projects" : overlay === "profile" ? "profile" : overlay === "settings" ? "settings" : "island";
  const select = (id: string) => {
    if (id === "island") island.set({ overlay: null, focus: null, phase: "hub" });
    if (id === "projects") island.set({ overlay: overlay === "grid" ? null : "grid" });
    if (id === "profile") island.set({ overlay: overlay === "profile" ? null : "profile" });
    if (id === "settings") island.set({ overlay: overlay === "settings" ? null : "settings" });
  };
  return (
    <div className={s.nav}>
      <GlassTabBar
        active={active}
        onSelect={select}
        tabs={[
          { id: "island", label: "Island", icon: Icon.island },
          { id: "projects", label: "Projects", icon: Icon.grid },
          { id: "profile", label: "Profile", icon: Icon.user },
          { id: "settings", label: "Settings", icon: Icon.gear },
        ]}
      />
      <GlassIconButton className={s.navIcon} label="View in VR" on={overlay === "vr"} onClick={() => island.set({ overlay: overlay === "vr" ? null : "vr" })}>{Icon.vr}</GlassIconButton>
    </div>
  );
}

/* ---------- hover tooltip (placed in 3D by the world) ---------- */
export function Tooltip({ slug }: { slug: string }) {
  const p = getProject(slug);
  const title = slug === "profile" ? pilot.name : slug === "boat" ? "The boat" : p?.title ?? slug;
  const kind = slug === "profile" ? "About me and contact" : slug === "boat" ? "Double-click to sail it" : p?.kind ?? "";
  return (
    <div data-lg className={cx(g.glass, s.tooltip)} role="tooltip">
      <h3 style={p ? titleStyle(slug, 1.35) : undefined}>{title}</h3>
      {kind && <p>{kind}</p>}
      {slug !== "boat" && <small>Click to open</small>}
    </div>
  );
}

/* ---------- project pane: the "page" for one project ---------- */
export function ProjectPane({ slug, className }: { slug: string; className?: string }) {
  const p = getProject(slug);
  if (!p) return null;
  const i = projects.indexOf(p);
  const prev = projects[(i - 1 + projects.length) % projects.length];
  const next = projects[(i + 1) % projects.length];
  const video = p.media.find((m) => m.kind === "video");
  const img = p.media.find((m) => m.kind === "image");
  return (
    <GlassPanel as="aside" className={cx(s.pane, className)} aria-labelledby={`pane-${p.slug}`} key={p.slug}>
      <div className={s.paneToolbar}>
        <GlassIconButton label={`Previous: ${prev.title}`} onClick={() => island.open(prev.slug)}>{Icon.prev}</GlassIconButton>
        <GlassChip>{i + 1} of {projects.length}</GlassChip>
        <span className={s.spacer} />
        <GlassIconButton label={`Next: ${next.title}`} onClick={() => island.open(next.slug)}>{Icon.next}</GlassIconButton>
        <GlassIconButton label="Back to the island" onClick={() => island.close()}>{Icon.close}</GlassIconButton>
      </div>
      <div className={cx(s.paneScroll, g.scrollFade)}>
        <h2 id={`pane-${p.slug}`} className={cx(g.title, s.paneTitle)} style={titleStyle(p.slug, 2.3)}>{p.title}</h2>
        <p className={s.paneKind}>{p.kind}</p>
        <ViewTransition name={`media-${p.slug}`} share="morph" default="none">
          <div className={s.media}>
            {video?.kind === "video" ? (
              <video src={video.src} poster={video.poster} autoPlay muted loop playsInline aria-label={video.alt} />
            ) : img?.kind === "image" ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={img.src} alt={img.alt} />
            ) : null}
          </div>
        </ViewTransition>
        <p className={s.summary}>{p.summary}</p>
        <div className={s.facts}>
          <GlassGroup>
            <GlassRow label="Engine"><span className={s.factValue}>{p.engine}</span></GlassRow>
            <GlassRow label="Platform"><span className={s.factValue}>{p.platform}</span></GlassRow>
            <GlassRow label="My role"><span className={s.factValue}>{p.role}</span></GlassRow>
            <GlassRow label={p.highlight.label}><span className={s.factValue}>{p.highlight.value}</span></GlassRow>
          </GlassGroup>
        </div>
        <div className={s.mechanic}>
          <h3>{p.mechanic.name}</h3>
          <p>{p.mechanic.text}</p>
        </div>
      </div>
      <div className={s.paneFooter}>
        <GlassLink variant="primary" href={`/work/${p.slug}`}>Open case study</GlassLink>
        {p.youtube && <GlassLink href={`https://www.youtube.com/watch?v=${p.youtube}`} external>{Icon.play} Full video</GlassLink>}
      </div>
    </GlassPanel>
  );
}

/* ---------- profile card ---------- */
export function ProfileCard({ className }: { className?: string }) {
  return (
    <GlassPanel as="aside" className={cx(s.profile, g.noBar, className)} aria-labelledby="profile-name">
      <div className={s.profileHead}>
        <div className={s.avatar} aria-hidden>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/media/me/portrait.webp" alt="" /></div>
        <h2 id="profile-name" className={g.title}>{pilot.name}</h2>
        <p className={s.role}>{pilot.role}</p>
      </div>
      <p className={s.bio}>{pilot.bio}</p>
      <div className={s.tools}>{pilot.tools.map((t) => <GlassChip key={t}>{t}</GlassChip>)}</div>
      <div className={s.aboutLinks}>
        <GlassLink href="/about" variant="primary">{Icon.user} More about me</GlassLink>
        <GlassLink href="/cv">{Icon.doc} CV</GlassLink>
      </div>
      <GlassGroup label="Contact">
        <GlassRow label="Email" hint={pilot.email}><GlassButton size="sm" variant="primary" onClick={() => island.set({ overlay: "contact" })}>{Icon.mail} Write</GlassButton></GlassRow>
        {pilot.links.map((l) => <GlassRow key={l.href} label={l.label}><GlassLink size="sm" href={l.href} external>Open {Icon.external}</GlassLink></GlassRow>)}
      </GlassGroup>
    </GlassPanel>
  );
}

/* ---------- all projects grid ---------- */
export function ProjectGrid() {
  const visited = useIsland((x) => x.visited);
  return (
    <GlassPanel as="section" className={cx(s.grid, g.noBar)} aria-labelledby="grid-title">
      <div className={s.gridHead}>
        <div><h2 id="grid-title" className={g.title}>Projects</h2><p className={s.gridSub}>{visited.length} of {TOTAL_DISCOVERABLE} explored. Each one is a landmark on the island.</p></div>
        <GlassIconButton label="Close" onClick={() => island.set({ overlay: null })}>{Icon.close}</GlassIconButton>
      </div>
      <div className={s.cards}>
        {projects.map((p) => (
          <button key={p.slug} data-lg className={cx(g.glass, s.card)} onClick={() => island.open(p.slug)}>
            <span className={s.cardMedia}>
              <ViewTransition name={`media-${p.slug}`} share="morph" default="none">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={thumb(p)} alt="" loading="lazy" />
              </ViewTransition>
              {visited.includes(p.slug) && <span className={s.seen} aria-label="Explored">✓</span>}
            </span>
            <strong style={titleStyle(p.slug, 1.1)}>{p.title}</strong>
            <span>{p.kind}</span>
          </button>
        ))}
      </div>
    </GlassPanel>
  );
}

/* ---------- loading + welcome ---------- */
export function LoadingPill({ progress }: { progress: number }) {
  return (
    <div data-lg className={cx(g.glass, g.regular, s.loading)} role="status" aria-live="polite">
      <p>Loading the island</p>
      <div className={s.bar}><i style={{ width: `${Math.round(progress * 100)}%` }} /></div>
    </div>
  );
}

export function WelcomePanel({ onEnter }: { onEnter: () => void }) {
  return (
    <GlassPanel className={s.welcome} aria-labelledby="welcome-title">
      <h1 id="welcome-title" className={g.title}>Welcome to my world</h1>
      <p>{pilot.name}, game and immersive experience designer. Every landmark on this island is one of my projects.</p>
      <div className={s.actionsCenter}>
        <GlassButton variant="primary" onClick={onEnter} autoFocus>Step ashore</GlassButton>
        <GlassLink href="/projects">Project list</GlassLink>
      </div>
    </GlassPanel>
  );
}

/* ---------- mobile bottom sheet ---------- */
export function MobileSheet() {
  const focus = useIsland((x) => x.focus);
  return (
    <GlassPanel className={s.sheet} enter={false}>
      <div className={s.grip} aria-hidden />
      {focus && focus !== "profile" ? (
        <ProjectPane slug={focus} className={s.sheetPane} />
      ) : (
        <div className={s.strip} role="list">
          {projects.map((p) => (
            <GlassButton key={p.slug} size="sm" role="listitem" onClick={() => island.open(p.slug)}>{p.title}</GlassButton>
          ))}
        </div>
      )}
    </GlassPanel>
  );
}

/* ---------- VR prompt ---------- */
export function VRPrompt({ supported, onEnter, onPreview }: { supported: boolean | null; onEnter: () => void; onPreview: () => void }) {
  return (
    <GlassPanel className={s.vr} aria-labelledby="vr-title">
      <div className={s.vrIcon} aria-hidden>{Icon.vr}</div>
      <h2 id="vr-title" className={g.title}>View in VR</h2>
      <p>
        {supported === false
          ? "No headset found in this browser. Open this page in the Meta Quest browser, or preview VR here with your mouse."
          : "Stand on the island in your headset. Point at a landmark and pull the trigger to open it."}
      </p>
      <div className={s.actionsCenter}>
        <GlassButton variant="primary" onClick={onEnter} disabled={supported === false}>Enter VR</GlassButton>
        <GlassButton onClick={() => island.set({ overlay: null })}>Not now</GlassButton>
      </div>
      <div className={s.actionsCenter} style={{ marginTop: "0.7rem" }}>
        <GlassButton size="sm" onClick={onPreview}>Preview with mouse</GlassButton>
      </div>
    </GlassPanel>
  );
}

/* ---------- settings (game-style options, Settings-app look) ---------- */
export function SettingsPanel() {
  const st = useIsland((x) => x.settings);
  const sound = useIsland((x) => x.sound);
  const set = island.setting;
  return (
    <GlassPanel as="section" className={s.settings} aria-labelledby="settings-title">
      <div className={s.settingsHead}>
        <h2 id="settings-title" className={g.title}>Settings</h2>
        <GlassIconButton label="Close settings" onClick={() => island.set({ overlay: null })}>{Icon.close}</GlassIconButton>
      </div>
      <div className={cx(s.settingsBody, g.scrollFade)}>
        <GlassGroup label="Appearance">
          <GlassRow label="Glass" hint={GLASS_HINT[st.glass]}>
            <GlassSegmented<GlassStyle> label="Glass style" value={st.glass} onChange={(v) => set("glass", v)}
              options={[{ value: "liquid", label: "Liquid" }, { value: "frosted", label: "Frosted" }, { value: "opaque", label: "Opaque" }]} />
          </GlassRow>
          <div className={s.themeRow} role="radiogroup" aria-label="Colour theme">
            <span className={s.themeLabel}>Colour theme</span>
            <div className={s.swatches}>
              {THEMES.map((th) => (
                <button key={th.id} role="radio" aria-checked={st.theme === th.id} aria-label={th.label} title={th.label}
                  className={cx(s.swatch, st.theme === th.id && s.swatchOn)} style={{ ["--sw" as string]: th.color }} onClick={() => set("theme", th.id)} />
              ))}
            </div>
          </div>
        </GlassGroup>

        <GlassGroup label="Time of day">
          <GlassRow label="Sky" hint={st.timeOfDay === "live" ? "Follows the time in Pune" : undefined}>
            <GlassSegmented<TimeOfDay> label="Time of day" value={st.timeOfDay} onChange={(v) => set("timeOfDay", v)}
              options={[{ value: "day", label: "Day" }, { value: "sunset", label: "Sunset" }, { value: "night", label: "Night" }, { value: "live", label: "Live" }]} />
          </GlassRow>
        </GlassGroup>

        <GlassGroup label="Graphics">
          <GlassRow label="Quality" hint="Lower it if the island stutters">
            <GlassSegmented<Quality> label="Graphics quality" value={st.quality} onChange={(v) => set("quality", v)}
              options={[{ value: "low", label: "Low" }, { value: "medium", label: "Medium" }, { value: "high", label: "High" }]} />
          </GlassRow>
          <GlassRow label="Look" hint="Painted brushwork, flat toon, or the classic render">
            <GlassSegmented<Look> label="Art style" value={st.look} onChange={(v) => set("look", v)}
              options={[{ value: "painted", label: "Painted" }, { value: "toon", label: "Toon" }, { value: "classic", label: "Classic" }]} />
          </GlassRow>
          <GlassRow label="Depth of field" hint="Miniature tilt-shift blur">
            <GlassToggle label="Depth of field" checked={st.dof} onChange={(v) => set("dof", v)} />
          </GlassRow>
          <div className={s.sliderRow}>
            <span aria-hidden>Soft</span>
            <GlassSlider label="Depth of field strength" value={st.dofStrength} onChange={(v) => set("dofStrength", v)} disabled={!st.dof} />
            <span aria-hidden>Strong</span>
          </div>
          <GlassRow label="Glow" hint="Bloom on lanterns, fire and screens">
            <GlassToggle label="Glow" checked={st.bloom} onChange={(v) => set("bloom", v)} />
          </GlassRow>
          <GlassRow label="Reduce motion">
            <GlassToggle label="Reduce motion" checked={st.motion === "reduced"} onChange={(v) => set("motion", v ? "reduced" : "full")} />
          </GlassRow>
        </GlassGroup>

        <GlassGroup label="Sound">
          <GlassRow label="Sound">
            <GlassToggle label="Sound" checked={sound} onChange={(v) => island.set({ sound: v })} />
          </GlassRow>
          <div className={s.sliderRow}>
            {Icon.soundOff}
            <GlassSlider label="Volume" value={st.volume} onChange={(v) => set("volume", v)} disabled={!sound} />
            {Icon.soundOn}
          </div>
          <GlassRow label="Ocean ambience"><GlassToggle label="Ocean ambience" checked={st.ambience} onChange={(v) => set("ambience", v)} /></GlassRow>
          <GlassRow label="Click sounds"><GlassToggle label="Click sounds" checked={st.effects} onChange={(v) => set("effects", v)} /></GlassRow>
        </GlassGroup>

        <GlassGroup label="Controls">
          <GlassRow label="Look around" hint="Drag, scroll to zoom" />
          <GlassRow label="Sail the boat" hint="Double-click the boat, then W A S D. Esc returns it to the dock." />
          <GlassRow label="Move between projects" hint="Left and right arrow keys" />
        </GlassGroup>

        <GlassButton onClick={() => island.resetSettings()}>Reset to defaults</GlassButton>
      </div>
    </GlassPanel>
  );
}

/* ---------- driving HUD ---------- */
export function DriveHUD() {
  const speed = useIsland((x) => x.boatSpeed);
  return (
    <GlassPanel className={s.drive} enter role="status" aria-live="off">
      <span className={s.speed}>{Math.abs(speed).toFixed(1)}<small>knots</small></span>
      <span className={s.keys} aria-label="W A S D to sail">
        <b className={s.key}>W</b><b className={s.key}>A</b><b className={s.key}>S</b><b className={s.key}>D</b><span>sail</span>
      </span>
      <GlassButton size="sm" onClick={() => window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }))}>
        <b className={s.key}>Esc</b> Return to dock
      </GlassButton>
    </GlassPanel>
  );
}

export function FlyHUD() {
  const speed = useIsland((x) => x.boatSpeed);
  return (
    <GlassPanel className={cx(s.drive, s.flyHud)} enter role="status" aria-live="off">
      <span className={s.speed}>{Math.abs(speed).toFixed(0)}<small>km/h</small></span>
      <span className={s.keys} aria-label="W A S D to fly, Q up, E down, Shift for speed">
        <b className={s.key}>W</b><b className={s.key}>A</b><b className={s.key}>S</b><b className={s.key}>D</b><span>fly</span>
        <b className={s.key}>Q</b><span>up</span><b className={s.key}>E</b><span>down</span><b className={s.key}>Shift</b><span>fast</span>
      </span>
      <GlassButton size="sm" onClick={() => window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }))}>
        <b className={s.key}>Esc</b> Put it back
      </GlassButton>
    </GlassPanel>
  );
}

/* ---------- iOS-style banners (discoveries, reward) ---------- */
export function Toaster() {
  const toasts = useIsland((x) => x.toasts);
  const [shown, setShown] = useState<(Toast & { closing?: boolean })[]>([]);
  const [seen, setSeen] = useState(toasts);
  const timers = useRef(new Map<number, ReturnType<typeof setTimeout>>());
  // keep removed banners for their exit animation (state adjusted during render, not in an effect)
  if (seen !== toasts) {
    setSeen(toasts);
    const ids = new Set(toasts.map((t) => t.id));
    const next = shown.map((t) => (ids.has(t.id) ? t : { ...t, closing: true }));
    for (const t of toasts) if (!next.find((n) => n.id === t.id)) next.push(t);
    setShown(next);
  }
  useEffect(() => {
    for (const t of shown) if (t.closing && !timers.current.has(t.id)) {
      timers.current.set(t.id, setTimeout(() => { setShown((p) => p.filter((x) => x.id !== t.id)); timers.current.delete(t.id); }, 380));
    }
  }, [shown]);
  return (
    <div className={s.toaster} aria-live="polite">
      {shown.map((t) => (
        <div key={t.id} data-lg data-state={t.closing ? "closed" : "open"} className={cx(g.glass, g.regular, s.toast, t.kind === "reward" && s.toastReward)}
          role="status" onClick={() => island.dismiss(t.id)}>
          <span className={s.toastIcon} aria-hidden>{t.kind === "reward" ? "★" : t.kind === "discover" ? "✦" : "i"}</span>
          <span className={s.toastText}><strong>{t.title}</strong>{t.body && <span>{t.body}</span>}</span>
          {t.kind === "reward" && <GlassButton size="sm" variant="primary" onClick={(e) => { e.stopPropagation(); island.set({ overlay: "contact" }); }}>Say hello</GlassButton>}
        </div>
      ))}
    </div>
  );
}

/* ---------- contact sheet: works with or without a mail app ---------- */
export function ContactSheet({ onClose }: { onClose: () => void }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try { await navigator.clipboard.writeText(pilot.email); } catch {
      const ta = document.createElement("textarea"); ta.value = pilot.email; document.body.appendChild(ta); ta.select(); document.execCommand("copy"); ta.remove();
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2200);
  };
  const subject = encodeURIComponent("Hello from your portfolio");
  return (
    <GlassPanel as="section" className={s.contact} aria-labelledby="contact-title">
      <GlassIconButton className={s.contactClose} label="Close" onClick={onClose}>{Icon.close}</GlassIconButton>
      <div className={s.contactPhoto}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/media/me/portrait.webp" alt={pilot.name} /></div>
      <h2 id="contact-title" className={g.title}>Let&rsquo;s make something</h2>
      <p className={s.contactLede}>Games, XR experiences, 3D work, or just a hello. I usually reply within a day.</p>
      <button className={cx(g.glass, s.emailChip)} data-lg onClick={copy} aria-live="polite">
        <span>{pilot.email}</span>
        <b>{copied ? "Copied" : "Copy"}</b>
      </button>
      <div className={s.contactActions}>
        <GlassLink variant="primary" href={`https://mail.google.com/mail/?view=cm&to=${pilot.email}&su=${subject}`} external>{Icon.mail} Write in Gmail</GlassLink>
        <GlassLink href={`mailto:${pilot.email}?subject=${subject}`}>Open mail app</GlassLink>
      </div>
      <div className={s.contactLinks}>
        {pilot.links.map((l) => <GlassLink key={l.href} size="sm" href={l.href} external>{l.label} {Icon.external}</GlassLink>)}
      </div>
    </GlassPanel>
  );
}

const GLASS_HINT: Record<GlassStyle, string> = {
  liquid: "Clear, light-bending glass",
  frosted: "Soft, milky, heavily blurred",
  opaque: "Printed newsprint, easiest to read",
};
const THEMES: { id: ColorTheme; label: string; color: string }[] = [
  { id: "lavender", label: "Lavender", color: "#cdbdff" },
  { id: "peach", label: "Peach", color: "#ffcbb0" },
  { id: "butter", label: "Butter", color: "#f5e3a3" },
  { id: "rose", label: "Rose", color: "#f6bccb" },
  { id: "marigold", label: "Marigold", color: "#ffc46b" },
  { id: "seaglass", label: "Sea glass", color: "#a6e8cf" },
];

export { s as screenStyles };

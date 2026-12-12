"use client";
// The whole website as a floating glass panel for VR headsets (HTML cannot render inside WebXR).
// Built with @react-three/uikit: real flexbox layout, scrolling, hover and ray clicks.
//   - Tabs: Island (go to any landmark), Projects, About, CV, Settings, Exit VR.
//   - Point a controller (or your hand) and pull the trigger / pinch to click. Drag to scroll.
//   - B or Y on the controller toggles the menu. When it is closed, a small "Menu" pill floats below your view.
//   - Clicking a landmark in the world opens that project here.
// Content comes from the same files as the website: src/data/projects.ts and src/data/cv.json.
/* eslint-disable jsx-a11y/alt-text -- uikit <Image> is a WebGL quad, not an <img>; nothing for alt to describe to */
import { useFrame, useThree } from "@react-three/fiber";
import { Container, Image, Text } from "@react-three/uikit";
import { useXR, useXRInputSourceState } from "@react-three/xr";
import { useEffect, useRef, useState, type ReactNode } from "react";
import * as THREE from "three";
import { projects, getProject, pilot, type Project } from "@/data/projects";
import cv from "@/data/cv.json";
import { island, useIsland, type TimeOfDay } from "@/state/store";
import { vrNav } from "./VRLocomotion";
import { uiSound } from "../audio";

type View = "island" | "projects" | "project" | "about" | "cv" | "settings";

// The panel font (Inter MSDF) only has ASCII glyphs; map typographic marks so nothing goes missing.
const MAP: Record<string, string> = { "’": "'", "‘": "'", "“": '"', "”": '"', "–": "-", "—": " - ", "·": "|", "→": "->", "…": "...", "×": "x", " ": " " };
function clean(s: string) {
  return s.replace(/\*\*/g, "").replace(/[’‘“”–—·→…× ]/g, (c) => MAP[c] ?? "").normalize("NFD").replace(/[^\x20-\x7e\n]/g, "");
}

// Palette: follows the site's own settings, the glass style (Opaque is printed newsprint, Liquid and
// Frosted are dark glass) and the colour theme (accent + the ink that sits on it). Values mirror
// src/ui/tokens.css and the print style in glass.module.css. Set by VRUI before the menu renders.
const THEMES: Record<string, [string, string]> = {
  marigold: ["#ffc46b", "#3a2203"], seaglass: ["#a6e8cf", "#0f3a2c"], lavender: ["#cdbdff", "#2a1d55"],
  peach: ["#ffcbb0", "#4a2410"], butter: ["#f5e3a3", "#3d3208"], rose: ["#f6bccb", "#4a1626"],
};
const C = {
  glass: new THREE.Color("#1d1c19"), // panel fill
  glassA: 0.98,
  edge: "#0b0a09",                   // keyline round the panel
  card: new THREE.Color("#f1ece1"),  // light cards sit on the panel at low alpha
  tint: "#ffc46b",                   // accent
  ink: "#3a2203",                    // text on the accent
  text: "#f1ece1",
  dim: "#cfc8ba",
  warm: "#ffc46b",
};
function applyPalette(glass: string, theme: string) {
  const [tint, ink] = THEMES[theme] ?? THEMES.marigold;
  C.tint = tint; C.warm = tint; C.ink = ink;
  if (glass === "opaque") {
    C.glass.set("#1d1c19"); C.glassA = 0.98; C.edge = "#0b0a09"; C.card.set("#f1ece1"); C.text = "#f1ece1"; C.dim = "#cfc8ba";
  } else {
    C.glass.set("#1a2126"); C.glassA = 0.9; C.edge = "#e9eef0"; C.card.set("#ffffff"); C.text = "#f6f3ee"; C.dim = "#cdd5d8";
  }
}

/** colour with alpha, as uikit wants it: [r, g, b, a] */
const rgba = (c: THREE.ColorRepresentation, a: number): [number, number, number, number] => { const k = new THREE.Color(c); return [k.r, k.g, k.b, a]; };

const PX = 0.0015; // metres per layout pixel: the 1100 px panel is 1.65 m wide
const W = 1100, H = 760;

const coverOf = (p: Project) => {
  const m = p.media.find((x) => x.kind === "image") ?? p.media[0];
  return m ? (m.kind === "video" ? m.poster : m.src) : undefined;
};

// one menu per session: keyed on the session so it starts fresh (open, Island tab) every time
// (or per desktop preview, store.vrSim, where clicks come from the gaze dot in the middle of the screen)
export default function VRUI() {
  const session = useXR((s) => s.session);
  const sim = useIsland((s) => s.vrSim);
  const glass = useIsland((s) => s.settings.glass);
  const theme = useIsland((s) => s.settings.theme);
  applyPalette(glass, theme);
  if (session) return <VRMenu key={sessionId(session)} exit={() => session.end()} />;
  if (sim) return <VRMenu key="sim" sim exit={() => island.exitVRPreview()} />;
  return null;
}
const ids = new WeakMap<XRSession, number>();
let nextId = 0;
const sessionId = (s: XRSession) => { if (!ids.has(s)) ids.set(s, ++nextId); return ids.get(s)!; };

function VRMenu({ exit, sim = false }: { exit: () => void; sim?: boolean }) {
  const camera = useThree((s) => s.camera);
  const panel = useRef<THREE.Group>(null);
  const pill = useRef<THREE.Group>(null);
  const [open, setOpen] = useState(true);
  // open / close sound when the menu toggles (not on first show)
  const wasOpen = useRef(open);
  useEffect(() => { if (wasOpen.current !== open) { wasOpen.current = open; uiSound(open ? "open" : "close"); } }, [open]);
  const [view, setView] = useState<View>("island");
  const [slug, setSlug] = useState<string | null>(null);
  const left = useXRInputSourceState("controller", "left");
  const right = useXRInputSourceState("controller", "right");
  const btn = useRef(false);
  const place = useRef(true);

  useEffect(() => {
    // entering VR: leave any desktop pane or flight behind
    island.set({ phase: "hub", overlay: null, focus: null });
    // a marker or landmark was clicked in the world: show that project
    let last: string | null = null;
    return island.subscribe(() => {
      const f = island.get().focus;
      if (f === last) return;
      last = f;
      if (!f) return;
      if (f === "profile") setView("about");
      else { setSlug(f); setView("project"); }
      setOpen(true); place.current = true;
      // hand focus back so clicking the same landmark again reopens the panel in front of you
      queueMicrotask(() => { last = null; island.set({ focus: null, phase: "hub" }); });
    });
  }, []);

  useEffect(() => {
    if (!sim) return;
    const k = (e: KeyboardEvent) => { if (!e.repeat && (e.key === "m" || e.key === "M")) setOpen((o) => { if (!o) place.current = true; return !o; }); };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [sim]);

  const tmp = useRef({ head: new THREE.Vector3(), dir: new THREE.Vector3(), q: new THREE.Vector3() });

  useFrame(() => {
    // B / Y toggles the menu
    const pressed = [left, right].some((st) => st?.gamepad?.["b-button"]?.state === "pressed" || st?.gamepad?.["y-button"]?.state === "pressed");
    if (pressed && !btn.current) { setOpen((o) => { if (!o) place.current = true; return !o; }); }
    btn.current = pressed;

    const t = tmp.current;
    camera.getWorldPosition(t.head);
    camera.getWorldDirection(t.dir);
    t.dir.y = 0;
    if (t.dir.lengthSq() < 1e-4) t.dir.set(0, 0, -1);
    t.dir.normalize();

    // panel: placed 1.3 m in front of your eyes when it opens, a touch below eye level, so the 1.65 m
    // panel fills a comfortable part of the view and reads easily (stays put so you can look around it)
    const g = panel.current;
    if (g && place.current) {
      g.position.copy(t.head).addScaledVector(t.dir, 1.3);
      g.position.y = t.head.y - 0.08;
      t.q.set(t.head.x, g.position.y, t.head.z);
      g.lookAt(t.q);
      place.current = false;
    }
    // pill: lazily follows your gaze, below eye level
    const p = pill.current;
    if (p) {
      const want = t.q.copy(t.head).addScaledVector(t.dir, 1.1);
      want.y = t.head.y - 0.55;
      if (p.position.distanceTo(want) > 0.6 || p.position.lengthSq() === 0) p.position.copy(want);
      else p.position.lerp(want, 0.04);
      p.lookAt(t.head.x, p.position.y, t.head.z);
    }
  });

  const go = (v: View) => { setView(v); if (v !== "project") { island.set({ focus: null, phase: "hub" }); } };
  const openProject = (s: string) => { setSlug(s); setView("project"); };

  return (
    <>
      <group ref={pill} visible={!open}>
        {!open && (
          <Container pixelSize={PX} depthTest={false} renderOrder={10} paddingX={34} paddingY={16} borderRadius={40} backgroundColor={rgba(C.glass, C.glassA)}
            borderWidth={3} borderColor={C.tint} hover={{ backgroundColor: rgba(C.tint, 0.25) }}
            onClick={() => { place.current = true; setOpen(true); }}>
            <Text fontSize={28} fontWeight="bold" color={C.text}>Menu</Text>
          </Container>
        )}
      </group>

      <group ref={panel} visible={open}>
        {open && (
          <Container pixelSize={PX} depthTest={false} renderOrder={10} width={W} height={H} flexDirection="column" padding={26} gap={18}
            borderRadius={44} backgroundColor={rgba(C.glass, C.glassA)} borderWidth={3} borderColor={rgba(C.edge, 0.85)}>
            <TabBar view={view} go={go} close={() => setOpen(false)} exit={exit} />
            <Container key={view + (slug ?? "")} flexGrow={1} flexShrink={1} flexDirection="column" overflow="scroll" gap={18} paddingRight={10}
              scrollbarColor={C.tint} scrollbarWidth={8} scrollbarBorderRadius={4}>
              {/* one unconstrained column inside the scroll area: without it flex shrinks the wrapping rows
                  (cards, chips) to zero height and they draw on top of each other */}
              <Container flexDirection="column" gap={18} flexShrink={0} width="100%">
              {view === "island" && <IslandView sim={sim} openProject={openProject} close={() => setOpen(false)} />}
              {view === "projects" && <ProjectsView openProject={openProject} />}
              {view === "project" && slug && <ProjectView slug={slug} back={() => go("projects")} close={() => setOpen(false)} />}
              {view === "about" && <AboutView />}
              {view === "cv" && <CvView openProject={openProject} />}
              {view === "settings" && <SettingsView recentre={() => { place.current = true; }} />}
              </Container>
            </Container>
          </Container>
        )}
      </group>
    </>
  );
}

/* ---------- building blocks ---------- */

function Button({ label, onClick, active, primary, small }: { label: string; onClick: () => void; active?: boolean; primary?: boolean; small?: boolean }) {
  const bg = primary ? C.warm : active ? C.tint : C.card;
  return (
    <Container flexShrink={0} paddingX={small ? 18 : 22} paddingY={small ? 9 : 12} borderRadius={30} backgroundColor={rgba(bg, primary || active ? 1 : 0.12)} hover={{ backgroundColor: rgba(bg, primary || active ? 0.85 : 0.28) }}
      active={{ backgroundColor: rgba(bg, 0.5) }} onClick={(e) => { e.stopPropagation(); uiSound("tap"); onClick(); }}>
      <Text fontSize={small ? 20 : 23} fontWeight="medium" color={primary || active ? C.ink : C.text}>{clean(label)}</Text>
    </Container>
  );
}

function TabBar({ view, go, close, exit }: { view: View; go: (v: View) => void; close: () => void; exit: () => void }) {
  const tabs: [View, string][] = [["island", "Island"], ["projects", "Projects"], ["about", "About"], ["cv", "CV"], ["settings", "Settings"]];
  return (
    <Container flexDirection="row" alignItems="center" gap={10} flexShrink={0}>
      <Text fontSize={26} fontWeight="bold" color={C.tint} marginRight={12}>Manujan</Text>
      {tabs.map(([v, l]) => <Button key={v} label={l} active={view === v || (v === "projects" && view === "project")} onClick={() => go(v)} />)}
      <Container flexGrow={1} />
      <Button label="Exit VR" onClick={exit} />
      <Button label="Close" primary onClick={close} />
    </Container>
  );
}

function Card({ children, padding = 24, gap = 10, ...rest }: { children: ReactNode; padding?: number; gap?: number } & Record<string, unknown>) {
  return (
    <Container flexDirection="column" padding={padding} gap={gap} borderRadius={28} backgroundColor={rgba(C.card, 0.08)} flexShrink={0} {...rest}>
      {children}
    </Container>
  );
}

const H1 = ({ children }: { children: string }) => <Text flexShrink={0} fontSize={46} fontWeight="bold" color={C.text}>{clean(children)}</Text>;
const H2 = ({ children }: { children: string }) => <Text flexShrink={0} fontSize={30} fontWeight="bold" color={C.text} marginTop={6}>{clean(children)}</Text>;
const Kicker = ({ children }: { children: string }) => <Text flexShrink={0} fontSize={20} fontWeight="medium" color={C.tint}>{clean(children).toUpperCase()}</Text>;
const Body = ({ children, dim }: { children: string; dim?: boolean }) => <Text flexShrink={0} fontSize={23} lineHeight={1.45} color={dim ? C.dim : C.text}>{clean(children)}</Text>;

function Widget({ value, label }: { value: string; label: string }) {
  return (
    <Card padding={20} gap={4} flexGrow={1} flexBasis={0}>
      <Text fontSize={34} fontWeight="bold" color={C.tint}>{clean(value)}</Text>
      <Text fontSize={19} color={C.dim}>{clean(label)}</Text>
    </Card>
  );
}

/* ---------- views ---------- */

function IslandView({ openProject, close, sim }: { openProject: (s: string) => void; close: () => void; sim: boolean }) {
  const visited = useIsland((s) => s.visited);
  return (
    <>
      <Card>
        <Kicker>Welcome to the island</Kicker>
        <H1>Walk around my work</H1>
        <Body>{sim
          ? "VR preview without a headset. Move the mouse to look. The white dot is your gaze: click to select. Hold the right mouse button to aim, let go to teleport. Q and E turn. M opens or closes this menu. Esc frees the mouse."
          : "Every landmark is a project. Push a thumbstick forward to aim, let go to teleport. Flick it left or right to turn. Point and pull the trigger to click. Press B or Y to open or close this menu."}</Body>
        <Container flexDirection="row" gap={10} marginTop={6}>
          <Button label="Back to the plaza" onClick={() => { vrNav.home(); close(); }} />
        </Container>
      </Card>
      <H2>Go to a landmark</H2>
      <Container flexDirection="row" flexWrap="wrap" gap={14}>
        {projects.map((p) => (
          <Card key={p.slug} width={498} flexDirection="row" alignItems="center" gap={16} padding={14}>
            <Image src={coverOf(p)} width={120} height={84} borderRadius={16} objectFit="cover" />
            <Container flexDirection="column" flexGrow={1} flexShrink={1} gap={6}>
              <Text fontSize={24} fontWeight="bold" color={C.text}>{clean(p.title)}</Text>
              <Text fontSize={18} color={visited.includes(p.slug) ? C.tint : C.dim}>{visited.includes(p.slug) ? "Visited" : clean(p.engine)}</Text>
              <Container flexDirection="row" gap={8}>
                <Button small label="Go there" onClick={() => { vrNav.goTo(p.slug); close(); }} />
                <Button small label="Read" onClick={() => { island.visit(p.slug); openProject(p.slug); }} />
              </Container>
            </Container>
          </Card>
        ))}
      </Container>
    </>
  );
}

function ProjectsView({ openProject }: { openProject: (s: string) => void }) {
  return (
    <>
      <Kicker>Selected work</Kicker>
      <H1>Projects</H1>
      <Container flexDirection="row" flexWrap="wrap" gap={16}>
        {projects.map((p) => (
          <Container key={p.slug} width={334} flexDirection="column" borderRadius={26} backgroundColor={rgba(C.card, 0.08)}
            hover={{ backgroundColor: rgba(C.card, 0.2) }} overflow="hidden" flexShrink={0}
            onClick={(e) => { e.stopPropagation(); uiSound("tap"); island.visit(p.slug); openProject(p.slug); }}>
            <Image src={coverOf(p)} width="100%" height={188} objectFit="cover" />
            <Container flexDirection="column" padding={16} gap={6}>
              <Text fontSize={25} fontWeight="bold" color={C.text}>{clean(p.title)}</Text>
              <Text fontSize={18} color={C.dim}>{clean(p.kind)}</Text>
            </Container>
          </Container>
        ))}
      </Container>
    </>
  );
}

function ProjectView({ slug, back, close }: { slug: string; back: () => void; close: () => void }) {
  const p = getProject(slug);
  if (!p) return <Body>Project not found.</Body>;
  const fact = p.fact ?? { value: p.year ?? "", label: "Year" };
  const images = p.media.map((m) => (m.kind === "video" ? { src: m.poster, alt: m.alt } : { src: m.src, alt: m.alt }));
  const extra = (p.archive ?? []).flatMap((a) => [...(a.images ?? []), ...(a.videos ?? []).map((v) => ({ src: `https://i.ytimg.com/vi/${v.id}/hqdefault.jpg`, alt: v.title }))]);
  return (
    <>
      <Container flexDirection="row" gap={10} flexShrink={0}>
        <Button small label="All projects" onClick={back} />
        <Button small label="Go there" onClick={() => { vrNav.goTo(slug); close(); }} />
      </Container>
      <Container flexDirection="row" gap={22} flexShrink={0}>
        <Image src={images[0]?.src} width={440} height={280} borderRadius={26} objectFit="cover" flexShrink={0} />
        <Container flexDirection="column" gap={10} flexGrow={1} flexShrink={1}>
          <Kicker>{p.kind}</Kicker>
          <H1>{p.title}</H1>
          <Body dim>{`${p.role} | ${p.engine} | ${p.platform}`}</Body>
          {p.team && <Body dim>{`Team: ${p.team}`}</Body>}
        </Container>
      </Container>
      <Container flexDirection="row" gap={14} flexShrink={0}>
        {fact.value && <Widget value={fact.value} label={fact.label} />}
        <Widget value={p.highlight.value} label={p.highlight.label} />
        <Widget value={p.engine.split(/[,(|]/)[0].trim()} label="Built with" />
      </Container>
      <Card><Body>{p.summary}</Body></Card>
      <Card>
        <Kicker>The mechanic</Kicker>
        <H2>{p.mechanic.name}</H2>
        <Body>{p.mechanic.text}</Body>
      </Card>
      {images.length > 1 && <Gallery items={images.slice(1)} />}
      {p.sections.map((s) => (
        <Card key={s.heading}>
          <H2>{s.heading}</H2>
          {s.body.map((b, i) => <Body key={i}>{b}</Body>)}
        </Card>
      ))}
      {p.archive?.map((a) => (
        <Card key={a.heading}>
          <H2>{a.heading}</H2>
          <Body>{a.text}</Body>
          {a.tools && <Body dim>{a.tools}</Body>}
        </Card>
      ))}
      {extra.length > 0 && <Gallery items={extra} />}
      {p.links?.length ? <Body dim>{`Links (open on a computer): ${p.links.map((l) => l.label).join(", ")}`}</Body> : null}
    </>
  );
}

function Gallery({ items }: { items: { src: string; alt: string }[] }) {
  return (
    <Container flexDirection="row" flexWrap="wrap" gap={12} flexShrink={0}>
      {items.map((m, i) => <Image key={m.src + i} src={m.src} width={337} height={210} borderRadius={20} objectFit="cover" />)}
    </Container>
  );
}

const stats = [{ label: "XR design", value: 92 }, { label: "3D art", value: 88 }, { label: "Game design", value: 90 }, { label: "Storytelling", value: 84 }];
const moves = [
  { key: "A", name: "Feel it in the body", text: "Grab, pull, punch: one action carries the whole experience." },
  { key: "B", name: "Build it in engine", text: "Prototype in Unity or Unreal the same week the idea lands." },
  { key: "X", name: "Model the world", text: "Blender to game-ready, within the poly budget." },
  { key: "Y", name: "Tell an old story", text: "Indian myth and craft, retold so you can play them." },
];

function AboutView() {
  return (
    <>
      <Container flexDirection="row" gap={24} flexShrink={0}>
        <Card width={330} padding={14} gap={12}>
          <Image src="/media/me/camera-collage.webp" width="100%" height={330} borderRadius={20} objectFit="cover" />
          <Text fontSize={30} fontWeight="bold" color={C.text}>Manujan</Text>
          {stats.map((s) => (
            <Container key={s.label} flexDirection="column" gap={4}>
              <Text fontSize={17} color={C.dim}>{s.label}</Text>
              <Container height={10} borderRadius={5} backgroundColor={rgba(C.card, 0.15)}>
                <Container width={`${s.value}%`} height={10} borderRadius={5} backgroundColor={C.tint} />
              </Container>
            </Container>
          ))}
        </Card>
        <Container flexDirection="column" gap={14} flexGrow={1} flexShrink={1}>
          <Kicker>About</Kicker>
          <H1>{pilot.name}</H1>
          <Text fontSize={24} fontWeight="medium" color={C.tint}>{clean(pilot.role)}</Text>
          <Body>{pilot.bio}</Body>
          <Body dim>{pilot.focus}</Body>
          <Body dim>{`${pilot.location} | ${pilot.email}`}</Body>
        </Container>
      </Container>
      <H2>Special moves</H2>
      <Container flexDirection="row" flexWrap="wrap" gap={14}>
        {moves.map((m) => (
          <Card key={m.key} width={498} flexDirection="row" gap={16} alignItems="center">
            <Container width={56} height={56} borderRadius={28} backgroundColor={C.tint} alignItems="center" justifyContent="center" flexShrink={0}>
              <Text fontSize={28} fontWeight="bold" color={C.ink}>{m.key}</Text>
            </Container>
            <Container flexDirection="column" gap={4} flexShrink={1}>
              <Text fontSize={23} fontWeight="bold" color={C.text}>{m.name}</Text>
              <Text fontSize={19} lineHeight={1.4} color={C.dim}>{m.text}</Text>
            </Container>
          </Card>
        ))}
      </Container>
      <H2>Tools</H2>
      <Container flexDirection="row" flexWrap="wrap" gap={10}>
        {pilot.tools.map((t) => (
          <Container key={t} paddingX={18} paddingY={9} borderRadius={22} backgroundColor={rgba(C.card, 0.1)}>
            <Text fontSize={20} color={C.text}>{clean(t)}</Text>
          </Container>
        ))}
      </Container>
    </>
  );
}

function CvView({ openProject }: { openProject: (s: string) => void }) {
  return (
    <>
      <Kicker>Curriculum vitae</Kicker>
      <H1>{cv.name.join(" ")}</H1>
      <Body dim>{`${cv.title.split(" | ").join("  |  ")}\n${cv.location} | ${cv.email} | Updated ${cv.updated}`}</Body>
      <Card><Body>{cv.summary}</Body></Card>
      <H2>Experience</H2>
      {cv.experience.map((e) => {
        const [role, org, when] = e.heading.split(" | ");
        return (
          <Card key={e.heading}>
            <Container flexDirection="row" justifyContent="space-between" gap={12}>
              <Text fontSize={25} fontWeight="bold" color={C.text} flexShrink={1}>{clean(role ?? "")}</Text>
              <Text fontSize={20} fontWeight="medium" color={C.tint}>{clean(when ?? "")}</Text>
            </Container>
            <Body dim>{org ?? ""}</Body>
            <Body>{e.text}</Body>
          </Card>
        );
      })}
      <H2>Projects</H2>
      <Container flexDirection="row" flexWrap="wrap" gap={14}>
        {cv.projects.map((p) => (
          <Card key={p.slug} width={498}>
            <Text fontSize={24} fontWeight="bold" color={C.text}>{clean(p.heading)}</Text>
            <Text fontSize={20} lineHeight={1.45} color={C.dim}>{clean(p.text)}</Text>
            {getProject(p.slug) && <Container flexDirection="row"><Button small label="Case study" onClick={() => openProject(p.slug)} /></Container>}
          </Card>
        ))}
      </Container>
      <H2>Skills</H2>
      <Card>
        {cv.skills.map((k) => (
          <Container key={k.group} flexDirection="column" gap={4} marginBottom={8}>
            <Text fontSize={20} fontWeight="bold" color={C.tint}>{clean(k.group)}</Text>
            <Body>{k.items}</Body>
          </Container>
        ))}
      </Card>
      <H2>Education</H2>
      <Card>
        {cv.education.map((e) => (
          <Container key={e.degree} flexDirection="column" gap={4} marginBottom={8}>
            <Text fontSize={23} fontWeight="bold" color={C.text}>{clean(e.degree)}</Text>
            <Body dim>{e.rest}</Body>
          </Container>
        ))}
      </Card>
      <H2>Freelance</H2>
      {cv.freelance.map((f) => (
        <Card key={f.heading}>
          <Text fontSize={23} fontWeight="bold" color={C.text}>{clean(f.heading)}</Text>
          <Body>{f.text}</Body>
        </Card>
      ))}
      <Body dim>The PDF version is on the website: /cv</Body>
    </>
  );
}

function SettingsView({ recentre }: { recentre: () => void }) {
  const st = useIsland((s) => s.settings);
  const sound = useIsland((s) => s.sound);
  const times: [TimeOfDay, string][] = [["live", "Live (Pune)"], ["day", "Day"], ["sunset", "Sunset"], ["night", "Night"]];
  const vol = Math.round(st.volume * 10) / 10;
  return (
    <>
      <Kicker>Settings</Kicker>
      <H1>Make it yours</H1>
      <Card>
        <H2>Time of day</H2>
        <Container flexDirection="row" gap={10} flexWrap="wrap">
          {times.map(([k, l]) => <Button key={k} label={l} active={st.timeOfDay === k} onClick={() => island.setting("timeOfDay", k)} />)}
        </Container>
      </Card>
      <Card>
        <H2>Sound</H2>
        <Container flexDirection="row" gap={10} alignItems="center" flexWrap="wrap">
          <Button label={sound ? "Sound on" : "Sound off"} active={sound} onClick={() => island.set({ sound: !sound })} />
          <Button label="Ocean ambience" active={st.ambience} onClick={() => island.setting("ambience", !st.ambience)} />
          <Button label="Click sounds" active={st.effects} onClick={() => island.setting("effects", !st.effects)} />
        </Container>
        <Container flexDirection="row" gap={10} alignItems="center">
          <Button label="-" onClick={() => island.setting("volume", Math.max(0, vol - 0.1))} />
          <Text fontSize={24} color={C.text} marginX={8}>{`Volume ${Math.round(vol * 100)}%`}</Text>
          <Button label="+" onClick={() => island.setting("volume", Math.min(1, vol + 0.1))} />
        </Container>
      </Card>
      <Card>
        <H2>Comfort</H2>
        <Body dim>Teleport and 30 degree snap turns keep motion sickness away. Move this panel in front of you any time.</Body>
        <Container flexDirection="row" gap={10}>
          <Button label="Recentre panel" onClick={recentre} />
          <Button label="Back to the plaza" onClick={() => vrNav.home()} />
        </Container>
      </Card>
    </>
  );
}

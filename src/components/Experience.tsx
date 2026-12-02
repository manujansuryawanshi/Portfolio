"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { projects, pilot } from "@/data/projects";
import styles from "./experience.module.css";

const World = dynamic(() => import("./world/World"), { ssr: false });

const pad = (n: number) => String(n).padStart(2, "0");

function hasWebGL() {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

function Boot({ onStart }: { onStart: () => void }) {
  const lines = [
    "Mounting world",
    `Placing ${projects.length} stations around the core`,
    "Spinning up the accretion disk",
    "Ready",
  ];
  const [shown, setShown] = useState(0);
  useEffect(() => {
    if (shown >= lines.length) return;
    const t = setTimeout(() => setShown((s) => s + 1), 380);
    return () => clearTimeout(t);
  }, [shown, lines.length]);
  const ready = shown >= lines.length;

  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onStart(); } };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onStart]);

  return (
    <div className={styles.boot}>
      <div className={styles.bootInner}>
        <p className={`mono ${styles.bootLog}`} aria-live="polite">
          {lines.slice(0, shown).map((l, i) => (
            <span key={l}>
              <span className={styles.ok}>{i === lines.length - 1 ? ">" : "ok"}</span> {l}
            </span>
          ))}
        </p>
        <h1 className={styles.bootName}>{pilot.name}</h1>
        <p className={styles.bootRole}>Game and immersive experience designer</p>
        <button className={`bracket ${styles.start} ${ready ? styles.startReady : ""}`} onClick={onStart} autoFocus>
          Press start
        </button>
        <Link href="/projects" className={`mono ${styles.skip}`}>Skip the world, show the project list</Link>
      </div>
    </div>
  );
}

function Panel({ index, onClose, onStep }: { index: number; onClose: () => void; onStep: (d: number) => void }) {
  const p = projects[index];
  const video = p.media.find((m) => m.kind === "video");
  const image = p.media.find((m) => m.kind === "image");
  return (
    <aside className={`bracket ${styles.panel}`} style={{ ["--bracket" as string]: p.color }} aria-labelledby="panel-title" key={p.slug}>
      <div className={styles.panelTop}>
        <span className="mono" style={{ color: p.color }}>Station {pad(index + 1)} of {pad(projects.length)}</span>
        <button className={`mono ${styles.close}`} onClick={onClose} aria-label="Back to the hub">Esc, back</button>
      </div>
      <h2 id="panel-title" className={styles.panelTitle}>{p.title}</h2>
      <p className={styles.panelKind}>{p.kind}</p>
      <div className={`${styles.panelMedia} ${video?.kind === "video" && video.portrait ? styles.portrait : ""}`}>
        {video?.kind === "video" ? (
          <video src={video.src} poster={video.poster} autoPlay muted loop playsInline aria-label={video.alt} />
        ) : image?.kind === "image" ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={image.src} alt={image.alt} />
        ) : null}
      </div>
      <dl className={styles.stats}>
        <div><dt className="mono">Engine</dt><dd>{p.engine}</dd></div>
        <div><dt className="mono">Platform</dt><dd>{p.platform}</dd></div>
        <div><dt className="mono">My role</dt><dd>{p.role}</dd></div>
      </dl>
      <div className={styles.mechanic}>
        <h3>{p.mechanic.name}</h3>
        <p>{p.mechanic.text}</p>
      </div>
      <div className={styles.panelActions}>
        <Link href={`/work/${p.slug}`} className={styles.primary} style={{ background: p.color }}>Open case file</Link>
        <div className={styles.stepper}>
          <button onClick={() => onStep(-1)} aria-label="Previous station">Prev</button>
          <button onClick={() => onStep(1)} aria-label="Next station">Next</button>
        </div>
      </div>
    </aside>
  );
}

function Profile({ onClose }: { onClose: () => void }) {
  return (
    <aside className={`bracket ${styles.profile}`} aria-labelledby="profile-title">
      <div className={styles.panelTop}>
        <span className="mono">Pilot profile</span>
        <button className={`mono ${styles.close}`} onClick={onClose}>Esc, close</button>
      </div>
      <h2 id="profile-title" className={styles.panelTitle}>{pilot.name}</h2>
      <p className={styles.panelKind}>{pilot.role}. {pilot.focus}</p>
      <p className={styles.bio}>{pilot.bio}</p>
      <h3 className={styles.subhead}>Tools</h3>
      <ul className={styles.tools}>{pilot.tools.map((t) => <li key={t}>{t}</li>)}</ul>
      <h3 className={styles.subhead}>Contact</h3>
      <p><a href={`mailto:${pilot.email}`}>{pilot.email}</a></p>
      <p className={styles.links}>{pilot.links.map((l) => <a key={l.href} href={l.href} target="_blank" rel="noreferrer">{l.label}</a>)}</p>
    </aside>
  );
}

const noopSubscribe = () => () => {};

function useMedia(query: string) {
  return useSyncExternalStore(
    (cb) => {
      const mq = window.matchMedia(query);
      mq.addEventListener("change", cb);
      return () => mq.removeEventListener("change", cb);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}

let webglCache: boolean | undefined;
const webglSnapshot = () => (webglCache ??= hasWebGL());

export default function Experience() {
  const router = useRouter();
  const [startedNow, setStarted] = useState(false);
  // returning visitors in the same tab skip the boot screen
  const resumed = useSyncExternalStore(noopSubscribe, () => sessionStorage.getItem("started") === "1", () => false);
  const started = startedNow || resumed;
  const webgl = useSyncExternalStore(noopSubscribe, webglSnapshot, () => null);
  const [focus, setFocus] = useState<number | null>(null);
  const [profile, setProfile] = useState(false);
  const reducedMotion = useMedia("(prefers-reduced-motion: reduce)");
  const compact = useMedia("(max-width: 820px)");

  useEffect(() => {
    if (webgl === false) router.replace("/projects");
  }, [webgl, router]);

  const start = useCallback(() => { sessionStorage.setItem("started", "1"); setStarted(true); }, []);
  const step = useCallback((d: number) => {
    setProfile(false);
    setFocus((f) => (f === null ? (d > 0 ? 0 : projects.length - 1) : (f + d + projects.length) % projects.length));
  }, []);

  useEffect(() => {
    if (!started) return;
    const k = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === "INPUT") return;
      if (e.key === "ArrowRight" || e.key === "d") step(1);
      else if (e.key === "ArrowLeft" || e.key === "a") step(-1);
      else if (e.key === "Escape") { setFocus(null); setProfile(false); }
      else if (e.key === "Enter" && focus !== null && document.activeElement === document.body) {
        router.push(`/work/${projects[focus].slug}`);
      }
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [started, step, focus, router]);

  if (webgl === false) return null;

  return (
    <main className={styles.root}>
      {webgl && <World focus={focus} onSelect={(i) => { setProfile(false); setFocus(i); }} reducedMotion={reducedMotion} compact={compact} showLabels={started} />}

      {!started && <Boot onStart={start} />}

      {started && (
        <>
          <header className={styles.top}>
            <button className={styles.id} onClick={() => { setFocus(null); setProfile(false); }}>
              <span className={styles.idName}>{pilot.name}</span>
              <span className={styles.idRole}>Games and immersive experiences</span>
            </button>
            <nav className={styles.nav} aria-label="Site">
              <button className={profile ? styles.navOn : ""} onClick={() => { setFocus(null); setProfile((v) => !v); }}>Profile</button>
              <Link href="/projects">Project list</Link>
            </nav>
          </header>

          {profile && <Profile onClose={() => setProfile(false)} />}
          {focus !== null && <Panel index={focus} onClose={() => setFocus(null)} onStep={step} />}

          {focus === null && (
            <nav className={styles.dock} aria-label="Stations">
              <p className={`mono ${styles.hint}`}>
                {compact ? "Drag to look around. Tap a station." : "Drag to look around. Click a station, or use the arrow keys."}
              </p>
              <ol className={styles.strip}>
                {projects.map((p, i) => (
                  <li key={p.slug}>
                    <button onClick={() => setFocus(i)} style={{ ["--accent" as string]: p.color }} aria-label={`${p.title}, ${p.kind}`}>
                      <span className="mono">{pad(i + 1)}</span>
                      <span className={styles.stripName}>{p.title}</span>
                    </button>
                  </li>
                ))}
              </ol>
            </nav>
          )}
        </>
      )}
    </main>
  );
}

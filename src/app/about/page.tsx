import type { Metadata } from "next";
import Link from "next/link";
import { pilot, projects } from "@/data/projects";
import { GlassLink, GlassChip } from "@/ui/Glass";
import { Icon } from "@/ui/icons";
import { cx } from "@/ui/cx";
import g from "@/ui/glass.module.css";
import ContactButton from "@/ui/ContactButton";
import { Reveal } from "../work/[slug]/CaseClient";
import { PlayerCard } from "./AboutClient";
import s from "./about.module.css";

export const metadata: Metadata = {
  title: "About",
  description: "Manujan Suryawanshi, XR designer, 3D generalist and game designer in Pune. Immersive worlds that engage the senses, from research to a shipped build.",
};

const numbers = [
  { value: String(projects.length), label: "Projects on the island" },
  { value: "3", label: "Shown to a live audience" },
  { value: "2", label: "Engines: Unity and Unreal" },
  { value: "BA", label: "In history, where the myths come from" },
];

const path = [
  { when: "2023", title: "Cosmos Maya", text: "Advanced Diploma in Animation (A+). On-the-job trainee in an animation production pipeline, finishing VFX shots." },
  { when: "2024", title: "BA in History", text: "Where my stories come from. Samudra Manthan and Warli Seasons both start here." },
  { when: "2026", title: "T Plus Plus", text: "3D Asset Developer, July to September. Game-ready props for real-time VR training, from gas masks to train cars." },
  { when: "2026", title: "In front of an audience", text: "Stellar Exploration at Meraki '26, Tiny Tracks at the IMD design show, and Torii Clash live on stage." },
  { when: "Now", title: "M.Des, Immersive Media Design", text: "MIT-ADT, Pune. Finishing in 2027, focused on games, XR and interaction." },
];

const principles = [
  { n: "01", title: "One verb, felt in the body", text: "Each experience rests on one action you do with your hands or your whole body: grab and pull the serpent, throw a real punch.", link: { slug: "samudra-manthan", label: "Samudra Manthan VR" } },
  { n: "02", title: "Say it without text", text: "Light, sound and water level tell you that you got it right, so the screen stays almost free of words.", link: { slug: "sunken-refuge", label: "Sunken Refuge" } },
  { n: "03", title: "It never dies on stage", text: "There is always a fallback: a keyboard override, an AI fighter ready to step in, a desktop mode when there is no headset.", link: { slug: "torii-clash", label: "Torii Clash" } },
  { n: "04", title: "From research to release", text: "I run the whole loop myself: research and playtests, game design, 3D art in Blender, the build in Unity or Unreal, and the show it ships to.", link: { slug: "asset-vault", label: "Asset vault" } },
];

const toolkit = [
  { group: "Engines", items: ["Unity (C#)", "Unreal (Blueprints)"] },
  { group: "XR", items: ["Meta Quest", "AR Foundation / ARCore"] },
  { group: "3D", items: ["Blender", "Maya", "Substance Painter", "InstaMAT"] },
  { group: "Design", items: ["Figma", "After Effects"] },
];

export default function AboutPage() {
  return (
    <main className={s.page}>
      <div className={s.backdrop} aria-hidden>
        <div className={s.backdropImg} />
        <span className={cx(s.orb, s.orbA)} /><span className={cx(s.orb, s.orbB)} />
      </div>

      <div className={g.scrollEdge} aria-hidden />
      <nav className={cx(g.glass, s.capsule)} data-lg aria-label="Site">
        <GlassLink size="sm" href="/" className={s.capsuleBtn}>{Icon.island} Island</GlassLink>
        <GlassLink size="sm" href="/projects" className={s.capsuleBtn}>{Icon.grid} Projects</GlassLink>
        <GlassLink size="sm" href="/cv" className={s.capsuleBtn}>{Icon.doc} CV</GlassLink>
      </nav>

      <header className={s.hero}>
        <div className={s.heroText}>
          <GlassChip className={s.kicker}><i className={s.dot} />About me</GlassChip>
          <h1 className={s.title}>I design worlds that engage the senses, where mind, body and intellect <em>meet through play.</em></h1>
          <p className={s.lede}>
            Hi, I&rsquo;m Manujan, an XR designer, 3D generalist and game designer based in {pilot.location.split(",")[0]}.
            I take an idea the whole way: I talk to players and research the subject, design the play, model the world in
            Blender, build it in Unity or Unreal, and test it with real people until it ships.
          </p>
          <p className={s.lede}>
            Most of my stories start in Indian mythology, history and traditional craft. I turn them into experiences you take
            part in: you churn a mythical ocean with your own arms, or finish a Warli painting with your fingertip. In my worlds
            people don&rsquo;t only play. They feel, think, explore and discover.
          </p>
          <div className={s.heroActions}>
            <ContactButton size="md">{Icon.mail} Get in touch</ContactButton>
            <GlassLink href="/projects">See the work</GlassLink>
            <GlassLink href="/cv">{Icon.doc} CV</GlassLink>
          </div>
        </div>
        <div className={s.heroPhoto}>
          <PlayerCard src="/media/me/camera-collage.webp" alt="Manujan with a camera, cut out over a halftone sky with a sun and clouds" />
        </div>
      </header>

      <section className={s.numbers} aria-label="In numbers">
        {numbers.map((n, k) => (
          <Reveal key={n.label} delay={k * 60} className={cx(g.glass, g.regular, s.number)}>
            <span className={s.numberValue}>{n.value}</span>
            <span className={s.numberLabel}>{n.label}</span>
          </Reveal>
        ))}
      </section>

      <section className={s.block} aria-labelledby="how">
        <h2 id="how" className={s.h2}>How I work</h2>
        <div className={s.principles}>
          {principles.map((p, k) => (
            <Reveal key={p.n} delay={k * 50} className={cx(g.glass, g.regular, s.principle)}>
              <span className={s.pIndex}>{p.n}</span>
              <h3>{p.title}</h3>
              <p>{p.text}</p>
              <Link href={`/work/${p.link.slug}`} className={s.pLink}>See it in {p.link.label} {Icon.next}</Link>
            </Reveal>
          ))}
        </div>
      </section>

      <section className={s.block} aria-labelledby="path">
        <h2 id="path" className={s.h2}>The path so far</h2>
        <ol className={s.path}>
          {path.map((p, k) => (
            <Reveal key={p.title} delay={k * 50} className={s.step}>
              <span className={s.when}>{p.when}</span>
              <span className={s.node} aria-hidden />
              <div className={cx(g.glass, g.regular, s.stepCard)} data-lg>
                <h3>{p.title}</h3>
                <p>{p.text}</p>
              </div>
            </Reveal>
          ))}
        </ol>
      </section>

      <section className={s.block} aria-labelledby="tools">
        <h2 id="tools" className={s.h2}>Toolkit</h2>
        <Reveal className={cx(g.glass, g.regular, s.toolkit)}>
          {toolkit.map((t) => (
            <div key={t.group} className={s.toolRow}>
              <span className={s.toolGroup}>{t.group}</span>
              <div className={s.toolChips}>{t.items.map((i) => <GlassChip key={i}>{i}</GlassChip>)}</div>
            </div>
          ))}
        </Reveal>
      </section>

      <Reveal className={cx(g.glass, g.regular, s.cta)}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/media/me/portrait.webp" alt="" className={s.ctaPhoto} />
        <h2 className={s.ctaTitle}>Let&rsquo;s make something</h2>
        <p className={s.ctaText}>Games, XR experiences, 3D work, or just a hello.</p>
        <div className={s.heroActions}>
          <ContactButton size="md">{Icon.mail} Get in touch</ContactButton>
          {pilot.links.map((l) => <GlassLink key={l.href} href={l.href} external>{l.label} {Icon.external}</GlassLink>)}
        </div>
      </Reveal>
    </main>
  );
}

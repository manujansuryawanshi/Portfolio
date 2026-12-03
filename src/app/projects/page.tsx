import type { Metadata } from "next";
import { ViewTransition } from "react";
import Link from "next/link";
import { projects, pilot } from "@/data/projects";
import { GlassLink } from "@/ui/Glass";
import { Icon } from "@/ui/icons";
import { cx } from "@/ui/cx";
import g from "@/ui/glass.module.css";
import s from "./list.module.css";
import { titleStyle } from "@/ui/projectType";
import ContactButton from "@/ui/ContactButton";

export const metadata: Metadata = { title: "Projects" };

const thumb = (p: (typeof projects)[number]) => {
  const v = p.media.find((m) => m.kind === "video");
  if (v?.kind === "video") return { src: v.poster, video: v.src };
  const i = p.media.find((m) => m.kind === "image");
  return { src: i?.kind === "image" ? i.src : "", video: undefined };
};

export default function ProjectsPage() {
  return (
    <main className={s.page}>
      <div className={s.backdrop} aria-hidden><span className={s.orbA} /><span className={s.orbB} /></div>

      <div className={g.scrollEdge} aria-hidden />
      <nav className={cx(g.glass, s.capsule)} data-lg aria-label="Site">
        <GlassLink size="sm" href="/" className={s.capsuleBtn}>{Icon.island} Back to the island</GlassLink>
        <GlassLink size="sm" href="/about" className={s.capsuleBtn}>{Icon.user} About me</GlassLink>
        <GlassLink size="sm" href="/cv" className={s.capsuleBtn}>{Icon.doc} CV</GlassLink>
      </nav>

      <header className={s.head}>
        <p className={s.kicker}>{pilot.name}</p>
        <h1 className={s.title}>Games and immersive experiences</h1>
        <p className={s.lede}>{pilot.bio}</p>
        <div className={s.links}>
          <ContactButton>{Icon.mail} Get in touch</ContactButton>
          {pilot.links.map((l) => <GlassLink key={l.href} size="sm" href={l.href} external>{l.label}</GlassLink>)}
        </div>
      </header>

      <ol className={s.grid}>
        {projects.map((p, i) => {
          const t = thumb(p);
          return (
            <li key={p.slug} className={s.item} style={{ ["--accent" as string]: p.color, animationDelay: `${i * 70}ms` }}>
              <Link href={`/work/${p.slug}`} className={cx(g.glass, g.regular, s.card)} data-lg>
                <ViewTransition name={`media-${p.slug}`} share="morph" default="none">
                  <span className={s.media}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={t.src} alt="" loading={i < 3 ? "eager" : "lazy"} />
                  </span>
                </ViewTransition>
                <span className={s.text}>
                  <span className={s.cardTitle} style={titleStyle(p.slug, 1.9)}>{p.title}</span>
                  <span className={s.kind}>{p.kind}</span>
                  <span className={s.meta}><i className={s.dot} />{p.engine.split(",")[0]}{p.year ? ` · ${p.year}` : ""}</span>
                </span>
              </Link>
            </li>
          );
        })}
      </ol>
    </main>
  );
}

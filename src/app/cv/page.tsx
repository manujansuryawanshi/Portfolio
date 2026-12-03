import type { Metadata } from "next";
import Link from "next/link";
import { Fragment } from "react";
import cv from "@/data/cv.json";
import { GlassLink, GlassChip } from "@/ui/Glass";
import { Icon } from "@/ui/icons";
import { cx } from "@/ui/cx";
import g from "@/ui/glass.module.css";
import ContactButton from "@/ui/ContactButton";
import { Reveal } from "../work/[slug]/CaseClient";
import a from "../about/about.module.css";
import s from "./cv.module.css";

// One source: src/data/cv.json feeds this page and the PDF (node scripts/cv/build.mjs). See FRAMEWORK.md, "CV".
export const metadata: Metadata = {
  title: "CV",
  description: `${cv.name.join(" ")}: ${cv.title}. Experience, projects, skills and education, with a PDF to download.`,
};

const PDF = "/Manujan_Suryawanshi_CV.pdf";

// "**bold** rest" -> <strong>bold</strong> rest
function Rich({ text }: { text: string }) {
  return <>{text.split(/\*\*(.+?)\*\*/g).map((part, i) => (i % 2 ? <strong key={i}>{part}</strong> : <Fragment key={i}>{part}</Fragment>))}</>;
}

// "Torii Clash (Unity 6 | YOLOv8-pose)" -> title + meta
const splitHeading = (h: string) => {
  const i = h.indexOf(" (");
  return i < 0 ? { title: h, meta: "" } : { title: h.slice(0, i), meta: h.slice(i + 2).replace(/\)(?=[^)]*$)/, "") };
};

export default function CvPage() {
  return (
    <main className={a.page}>
      <div className={a.backdrop} aria-hidden>
        <div className={a.backdropImg} />
        <span className={cx(a.orb, a.orbA)} /><span className={cx(a.orb, a.orbB)} />
      </div>

      <div className={g.scrollEdge} aria-hidden />
      <nav className={cx(g.glass, a.capsule)} data-lg aria-label="Site">
        <GlassLink size="sm" href="/" className={a.capsuleBtn}>{Icon.island} Island</GlassLink>
        <GlassLink size="sm" href="/projects" className={a.capsuleBtn}>{Icon.grid} Projects</GlassLink>
        <GlassLink size="sm" href="/about" className={a.capsuleBtn}>{Icon.user} About</GlassLink>
      </nav>

      <header className={cx(g.glass, g.regular, s.hero)} data-lg>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/media/me/portrait.webp" alt="" className={s.photo} />
        <div className={s.heroText}>
          <GlassChip className={a.kicker}><i className={a.dot} />Curriculum vitae</GlassChip>
          <h1 className={s.name}>{cv.name.join(" ")}</h1>
          <p className={s.role}>{cv.title.split(" | ").join("  ·  ")}</p>
          <p className={s.meta}>{cv.location} · <a href={`mailto:${cv.email}`}>{cv.email}</a></p>
          <div className={a.heroActions}>
            <GlassLink variant="primary" href={PDF} external download>{Icon.download} Download PDF</GlassLink>
            <ContactButton size="md">{Icon.mail} Get in touch</ContactButton>
          </div>
          <p className={s.updated}>Updated {cv.updated}</p>
        </div>
      </header>

      <div className={s.layout}>
        <div className={s.main}>
          <Section id="summary" title="Summary">
            <Reveal className={cx(g.glass, g.regular, s.card)}><p className={s.lead}>{cv.summary}</p></Reveal>
          </Section>

          <Section id="experience" title="Experience">
            {cv.experience.map((e, k) => {
              const [role, org, when] = e.heading.split(" | ");
              return (
                <Reveal key={e.heading} delay={k * 50} className={cx(g.glass, g.regular, s.card)}>
                  <div className={s.entryHead}><h3>{role}</h3><span className={s.when}>{when}</span></div>
                  <p className={s.org}>{org}</p>
                  <p className={s.body}><Rich text={e.text} /></p>
                </Reveal>
              );
            })}
          </Section>

          <Section id="projects" title="Projects">
            <div className={s.projects}>
              {cv.projects.map((p, k) => {
                const h = splitHeading(p.heading);
                return (
                  <Reveal key={p.slug} delay={(k % 2) * 50} className={cx(g.glass, g.regular, s.card, s.project)}>
                    <h3>{h.title}</h3>
                    {h.meta && <p className={s.org}>{h.meta}</p>}
                    <p className={s.body}><Rich text={p.text} /></p>
                    <Link href={`/work/${p.slug}`} className={a.pLink}>Case study {Icon.next}</Link>
                  </Reveal>
                );
              })}
            </div>
          </Section>
        </div>

        <aside className={s.side}>
          <Section id="skills" title="Skills">
            <Reveal className={cx(g.glass, g.regular, s.card)}>
              {cv.skills.map((k) => (
                <div key={k.group} className={s.skill}>
                  <h3>{k.group}</h3>
                  <div className={s.chips}>
                    {k.items.replace(/\.$/, "").split(/,\s(?![^()]*\))/).map((i) => <GlassChip key={i}>{i}</GlassChip>)}
                  </div>
                </div>
              ))}
            </Reveal>
          </Section>

          <Section id="education" title="Education">
            <Reveal className={cx(g.glass, g.regular, s.card)}>
              {cv.education.map((e) => (
                <div key={e.degree} className={s.edu}><h3>{e.degree}</h3><p>{e.rest}</p></div>
              ))}
            </Reveal>
          </Section>

          <Section id="freelance" title="Freelance">
            {cv.freelance.map((f) => (
              <Reveal key={f.heading} className={cx(g.glass, g.regular, s.card)}>
                <h3 className={s.small}>{f.heading}</h3>
                <p className={s.body}>{f.text}</p>
              </Reveal>
            ))}
          </Section>

          <Section id="links" title="Links">
            <Reveal className={cx(g.glass, g.regular, s.card, s.links)}>
              {cv.links.filter((l) => !l.url.includes("vercel.app")).map((l) => (
                <a key={l.url} href={l.url} target="_blank" rel="noreferrer">{l.label} {Icon.external}</a>
              ))}
              <p className={s.refs}>References {cv.referencesNote.charAt(0).toLowerCase() + cv.referencesNote.slice(1)}</p>
            </Reveal>
          </Section>
        </aside>
      </div>
    </main>
  );
}

function Section({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section className={s.section} aria-labelledby={id}>
      <h2 id={id} className={s.h2}>{title}</h2>
      {children}
    </section>
  );
}

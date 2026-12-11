import type { Metadata } from "next";
import { ViewTransition } from "react";
import { notFound } from "next/navigation";
import { projects, getProject } from "@/data/projects";
import { GlassLink, GlassChip } from "@/ui/Glass";
import { Icon } from "@/ui/icons";
import { cx } from "@/ui/cx";
import g from "@/ui/glass.module.css";
import { Reveal, TiltFrame, Gallery, YouTubeLite } from "./CaseClient";
import s from "./case.module.css";
import { titleStyle, heroTitleStyle } from "@/ui/projectType";
import ContactButton from "@/ui/ContactButton";

export function generateStaticParams() {
  return projects.map((p) => ({ slug: p.slug }));
}

export const dynamicParams = false;

export async function generateMetadata(props: PageProps<"/work/[slug]">): Promise<Metadata> {
  const { slug } = await props.params;
  const p = getProject(slug);
  if (!p) return {};
  return { title: p.title, description: `${p.kind}. ${p.summary}` };
}

export default async function CasePage(props: PageProps<"/work/[slug]">) {
  const { slug } = await props.params;
  const p = getProject(slug);
  if (!p) notFound();
  const i = projects.indexOf(p);
  const prev = projects[(i - 1 + projects.length) % projects.length];
  const next = projects[(i + 1) % projects.length];
  const [lead, ...rest] = p.media;
  const poster = lead?.kind === "video" ? lead.poster : lead?.src;
  const nextLead = next.media[0];
  const nextThumb = nextLead?.kind === "video" ? nextLead.poster : nextLead?.src;

  const widgets = [
    p.fact ?? { value: p.year ?? "", label: "Year" },
    { value: p.highlight.value, label: p.highlight.label },
    { value: p.engine.split(",")[0].split("(")[0].trim(), label: "Built with" },
  ];

  return (
    <main className={s.page} style={{ ["--accent" as string]: p.color }}>
      {/* atmosphere: the project's own key image, blurred, with drifting liquid light */}
      <div className={s.backdrop} aria-hidden>
        {poster && <div className={s.backdropImg} style={{ backgroundImage: `url(${poster})` }} />}
        {lead?.kind === "video" && <video className={s.backdropVideo} src={lead.src} autoPlay muted loop playsInline preload="metadata" tabIndex={-1} />}
        <span className={cx(s.orb, s.orbA)} /><span className={cx(s.orb, s.orbB)} /><span className={cx(s.orb, s.orbC)} />
      </div>

      {/* scroll edge effect: content softly blurs as it slides under the floating capsule */}
      <div className={g.scrollEdge} aria-hidden />
      <nav className={cx(g.glass, s.capsule)} data-lg aria-label="Case study">
        <GlassLink size="sm" href="/" className={s.capsuleBtn}>{Icon.island} Island</GlassLink>
        <span className={s.capsuleTitle} style={titleStyle(p.slug, 1.0)}>{p.title}</span>
        <span className={s.capsuleCount}>{i + 1} / {projects.length}</span>
        <GlassLink size="sm" href={`/work/${prev.slug}`} className={s.capsuleIcon} aria-label={`Previous: ${prev.title}`}>{Icon.prev}</GlassLink>
        <GlassLink size="sm" href={`/work/${next.slug}`} className={s.capsuleIcon} aria-label={`Next: ${next.title}`}>{Icon.next}</GlassLink>
      </nav>

      <header className={s.hero}>
        <div className={s.heroText}>
          <GlassChip className={s.kindChip}><i className={s.dot} />{p.kind}</GlassChip>
          {p.shownAt && (
            <a href="#shown" className={s.shownBadge}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.shownAt.logo.src} alt={p.shownAt.logo.alt} />
              <span>{p.shownAt.badge} · {p.shownAt.event}</span>
            </a>
          )}
          <h1 className={s.title} style={heroTitleStyle(p.slug, 3.2, 7, 6.8)}>{p.title}</h1>
          <p className={s.lede}>{p.summary}</p>
          <div className={s.heroActions}>
            {p.youtube && <GlassLink variant="primary" href="#film">{Icon.play} Watch the film</GlassLink>}
            <GlassLink href="#story">Read the story</GlassLink>
          </div>
        </div>

        <div className={s.heroMediaWrap}>
          <TiltFrame>
            <ViewTransition name={`media-${p.slug}`} share="morph" default="none">
              <div className={cx(g.glass, s.heroMedia)} data-lg>
                {lead?.kind === "video"
                  ? <video src={lead.src} poster={lead.poster} autoPlay muted loop playsInline aria-label={lead.alt} />
                  // eslint-disable-next-line @next/next/no-img-element
                  : lead ? <img src={lead.src} alt={lead.alt} /> : null}
              </div>
            </ViewTransition>
            {widgets.map((w, k) => (
              <div key={w.label} className={cx(g.glass, g.regular, s.widget, s[`w${k}`])} data-lg>
                <span className={s.widgetValue}>{w.value}</span>
                <span className={s.widgetLabel}>{w.label}</span>
              </div>
            ))}
          </TiltFrame>
        </div>
      </header>

      <div className={s.body} id="story">
        <aside className={s.side}>
          <Reveal className={cx(g.glass, g.regular, s.spec)}>
            <p className={s.specLabel}>Project</p>
            <dl>
              <div><dt>Engine</dt><dd>{p.engine}</dd></div>
              <div><dt>Platform</dt><dd>{p.platform}</dd></div>
              <div><dt>My role</dt><dd>{p.role}</dd></div>
              {p.team && <div><dt>Team</dt><dd>{p.team}</dd></div>}
            </dl>
            <div className={s.specContact}><ContactButton>{Icon.mail} Get in touch</ContactButton></div>
            {p.links && (
              <div className={s.specLinks}>
                {p.links.map((l) => <GlassLink key={l.href} size="sm" href={l.href} external>{l.label} {Icon.external}</GlassLink>)}
              </div>
            )}
          </Reveal>
        </aside>

        <article className={s.article}>
          <Reveal className={cx(g.glass, g.regular, s.feature)}>
            <span className={s.featureGlow} aria-hidden />
            <p className={s.eyebrowless}>The core mechanic</p>
            <h2 className={s.featureTitle}>{p.mechanic.name}</h2>
            <p className={s.featureText}>{p.mechanic.text}</p>
          </Reveal>

          {p.sections.map((sec, k) => (
            <Reveal key={sec.heading} delay={k * 40} className={cx(g.glass, g.regular, s.section)}>
              <span className={s.sectionIndex} aria-hidden>{String(k + 1).padStart(2, "0")}</span>
              <h2>{sec.heading}</h2>
              {sec.body.map((b, j) => <p key={j}>{b}</p>)}
            </Reveal>
          ))}

          {p.shownAt && (
            <Reveal className={cx(g.glass, g.regular, s.section, s.shown)}>
              <div id="shown" className={s.shownHead}>
                <a href={p.shownAt.href} target="_blank" rel="noreferrer" className={s.shownLogo}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={p.shownAt.logo.src} alt={p.shownAt.logo.alt} />
                </a>
                <div>
                  <h2>{p.shownAt.event}</h2>
                  <p className={s.shownMeta}>{p.shownAt.place} · {p.shownAt.date}</p>
                </div>
              </div>
              <p>{p.shownAt.text}</p>
              <Gallery items={p.shownAt.images.map((im) => ({ kind: "image" as const, ...im }))} />
            </Reveal>
          )}

          {p.note && <Reveal className={s.note}>{p.note}</Reveal>}
        </article>
      </div>

      {p.youtube && (
        <section className={s.film} id="film" aria-label="Full video">
          <Reveal className={cx(g.glass, g.regular, s.filmFrame)}>
            <iframe
              src={`https://www.youtube-nocookie.com/embed/${p.youtube}?rel=0`}
              title={`${p.title}: full video`}
              loading="lazy"
              allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen"
              allowFullScreen
            />
          </Reveal>
        </section>
      )}

      {rest.length > 0 && (
        <section className={s.gallery} aria-label="Gallery">
          <h2 className={s.galleryTitle}>Gallery</h2>
          <Gallery items={rest} />
        </section>
      )}

      {p.archive && (
        <section className={s.archive} aria-label="More work">
          <h2 className={s.galleryTitle}>More work</h2>
          {p.archive.map((grp) => (
            <div key={grp.heading} className={s.archiveGroup}>
              <Reveal className={s.archiveHead}>
                <h3>{grp.heading}</h3>
                <p>{grp.text}</p>
                {grp.tools && <GlassChip>{grp.tools}</GlassChip>}
              </Reveal>
              {grp.videos && (
                <div className={s.videoGrid}>
                  {grp.videos.map((v, k) => (
                    <Reveal key={v.id} delay={(k % 3) * 60} className={s.videoCard}>
                      <YouTubeLite id={v.id} title={v.title} />
                      <span className={s.videoTitle}>{v.title}</span>
                    </Reveal>
                  ))}
                </div>
              )}
              {grp.images && <Gallery items={grp.images.map((im) => ({ kind: "image" as const, ...im }))} />}
            </div>
          ))}
        </section>
      )}

      <Reveal as="section" className={s.nextWrap}>
        <GlassLink href={`/work/${next.slug}`} className={s.next} style={{ ["--next" as string]: next.color }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {nextThumb && <img src={nextThumb} alt="" className={s.nextImg} />}
          <span className={s.nextText}>
            <span className={s.nextLabel}>Next project</span>
            <span className={s.nextTitle} style={heroTitleStyle(next.slug, 2, 4, 3.2)}>{next.title}</span>
            <span className={s.nextKind}>{next.kind}</span>
          </span>
          <span className={s.nextArrow} aria-hidden>{Icon.next}</span>
        </GlassLink>
      </Reveal>
    </main>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ViewTransition } from "react";
import { caseStudies } from "@/content/content";
import { ACCENT_HEX, accentStyle } from "@/lib/theme";
import { WORLD_MAP } from "@/lib/worlds";
import { PlanetView } from "@/components/planet/PlanetView";
import { projectScreenshots } from "@/lib/assets";
import { BackIcon } from "@/components/icons";
import { ExternalLink } from "@/components/ExternalLink";
import { Reveal } from "@/components/Reveal";
import { stagger } from "@/lib/stagger";
import { ProjectVisual } from "@/components/visuals/ProjectVisual";
import { PhoneGallery, SELKIE_SHOTS } from "@/components/visuals/Phones";
import { Toc } from "./Toc";
import styles from "./case.module.css";

type Params = { params: Promise<{ slug: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return caseStudies.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const cs = caseStudies.find((c) => c.slug === slug);
  if (!cs) return {};
  return {
    title: cs.title,
    description: cs.summary,
    alternates: { canonical: `/work/${cs.slug}` },
    openGraph: {
      type: "article",
      url: `/work/${cs.slug}`,
      title: cs.title,
      description: cs.summary,
    },
    twitter: { card: "summary_large_image", title: cs.title, description: cs.summary },
  };
}

const idFor = (heading: string) =>
  heading
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

export default async function CaseStudyPage({ params }: Params) {
  const { slug } = await params;
  const index = caseStudies.findIndex((c) => c.slug === slug);
  if (index < 0) notFound();
  const cs = caseStudies[index];
  const prev = caseStudies[(index - 1 + caseStudies.length) % caseStudies.length];
  const next = caseStudies[(index + 1) % caseStudies.length];
  const extraShots = cs.visual === "selkie" ? [] : projectScreenshots(cs.slug);
  const toc = cs.sections.map((s) => ({ id: idFor(s.heading), label: s.heading }));

  return (
    <ViewTransition enter="page" exit="page" default="none">
      <main id="main" tabIndex={-1} className={styles.main} style={accentStyle(cs)}>
        <div className="container">
          <Link href="/#work" className={styles.back}>
            <BackIcon /> All work
          </Link>

          <header className={styles.header}>
            {/* this project's moon from the hero, turning slowly on its orbit */}
            <div className={styles.planet} aria-hidden="true">
              <PlanetView
                map={WORLD_MAP[cs.world]}
                accent={ACCENT_HEX[cs.accent]}
                orbit
                spin={60}
                className={styles.planetCanvas}
              />
            </div>
            <p className={styles.context}>{cs.context}</p>
            <ViewTransition name={`title-${cs.slug}`} share="morph" default="none">
              <h1 className={styles.title}>{cs.title}</h1>
            </ViewTransition>
            <p className={styles.summary}>{cs.summary}</p>
          </header>

          {/* above the fold: a CSS load animation, so it never waits for hydration */}
          <dl className={styles.meta}>
            <div className={styles.in}>
              <dt>Role</dt>
              <dd>{cs.role}</dd>
            </div>
            <div className={styles.in} style={stagger(1)}>
              <dt>Team</dt>
              <dd>{cs.team}</dd>
            </div>
            <div className={styles.in} style={stagger(2)}>
              <dt>Timeline</dt>
              <dd>{cs.timeline}</dd>
            </div>
            <div className={styles.in} style={stagger(3)}>
              <dt>Stack</dt>
              <dd>
                <ul className="chips" role="list">
                  {cs.stack.map((s) => (
                    <li key={s} className="chip">
                      {s}
                    </li>
                  ))}
                </ul>
              </dd>
            </div>
          </dl>

          {cs.links.length > 0 && (
            <div className={styles.links}>
              {cs.links.map((l) => (
                <ExternalLink key={l.href} href={l.href} className="btn btnGhost">
                  {l.label}
                </ExternalLink>
              ))}
            </div>
          )}

          <dl className={styles.facts}>
            {cs.facts.map((f) => (
              <div key={f.label} className={styles.fact}>
                <dt>{f.label}</dt>
                <dd>{f.value}</dd>
              </div>
            ))}
          </dl>

          {cs.visual && (
            <Reveal mode="clip" className={`panel ${styles.visual}`}>
              <ProjectVisual project={cs} context="case" />
            </Reveal>
          )}

          {extraShots.length > 0 && (
            <PhoneGallery
              label={`${cs.title} screenshots`}
              shots={extraShots.map((src, i) => ({ src, alt: `${cs.title} screenshot ${i + 1}` }))}
            />
          )}

          <div className={styles.layout}>
            <article className={styles.prose}>
              {cs.sections.map((s) => (
                <section
                  key={s.heading}
                  id={idFor(s.heading)}
                  aria-labelledby={`${idFor(s.heading)}-h`}
                  className={styles.block}
                >
                  <h2 id={`${idFor(s.heading)}-h`} className={styles.h2}>
                    {s.heading}
                  </h2>
                  {s.body?.map((p) => (
                    <p key={p}>{p}</p>
                  ))}
                  {s.points && (
                    <ul className={styles.points}>
                      {s.points.map((p) => (
                        <li key={p}>{p}</li>
                      ))}
                    </ul>
                  )}
                  {cs.visual === "selkie" && s.heading === "What I built" && (
                    <PhoneGallery label="Selkie screenshots" shots={SELKIE_SHOTS} />
                  )}
                </section>
              ))}
            </article>
            <Toc items={toc} />
          </div>

          <nav className={styles.pager} aria-label="More case studies">
            <Link
              href={`/work/${prev.slug}`}
              className={styles.pagerLink}
              style={accentStyle(prev)}
            >
              <span className={styles.pagerDir}>Previous</span>
              <span className={styles.pagerTitle}>{prev.title}</span>
              <span className="visually-hidden">: {prev.summary}</span>
            </Link>
            <Link
              href={`/work/${next.slug}`}
              className={`${styles.pagerLink} ${styles.pagerNext}`}
              style={accentStyle(next)}
            >
              <span className={styles.pagerDir}>Next</span>
              <span className={styles.pagerTitle}>{next.title}</span>
              <span className="visually-hidden">: {next.summary}</span>
            </Link>
          </nav>
        </div>
      </main>
    </ViewTransition>
  );
}

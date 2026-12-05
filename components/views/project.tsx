import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CaseStudySections } from "@/components/views/case-study";
import { ModeLink } from "@/components/shell/mode-link";
import { Cta, JsonLd } from "@/components/ui";
import { caseStudies, getCaseStudy, localizeCaseStudy, projectTitle } from "@/content/projects";
import { href } from "@/content/routes";
import type { Locale } from "@/content/types";
import { format, uiFor } from "@/content/ui";
import { absoluteUrl, buildMetadata } from "@/lib/metadata";
import { projectSchema } from "@/lib/project-schema";
import { modeIndex } from "@/lib/mode-index";

/** Parámetros de `/proyectos/[slug]/` (mismo slug en todos los idiomas). */
export function projectParams() {
  return caseStudies.map(({ slug }) => ({ slug }));
}

export function projectMetadata(locale: Locale, slug: string) {
  const project = getCaseStudy(slug);
  if (!project) return {};
  const title = projectTitle(project, locale);
  return buildMetadata({
    route: "project", params: { slug: project.slug }, locale,
    title: format(uiFor(locale, "project").caseStudyTitle, { title }), description: project.summary[locale],
    image: { url: project.image, alt: project.alt?.[locale] ?? title },
  });
}

export function ProjectView({ locale, slug }: { locale: Locale; slug: string }) {
  const caseStudy = getCaseStudy(slug);
  if (!caseStudy) notFound();
  const copy = uiFor(locale, "project");
  const nav = uiFor(locale, "nav");
  const common = uiFor(locale, "common");
  const a11y = uiFor(locale, "a11y");
  const modeCopy = uiFor(locale, "mode");
  // Vista localizada con la forma que usa el JSX de abajo.
  const project = {
    slug: caseStudy.slug, year: caseStudy.year, image: caseStudy.image, technologies: caseStudy.technologies,
    title: projectTitle(caseStudy, locale), alt: caseStudy.alt?.[locale] ?? projectTitle(caseStudy, locale),
    summary: caseStudy.summary[locale], challenge: caseStudy.challenge[locale], solution: caseStudy.solution[locale],
    client: caseStudy.client[locale], location: caseStudy.location[locale], category: caseStudy.category[locale],
    services: caseStudy.services[locale], status: copy.statusLabels[caseStudy.status],
  };
  const extended = caseStudy.caseStudy ? localizeCaseStudy(caseStudy.caseStudy, locale) : undefined;
  const caseLabels = { nav: copy.caseNavLabel, problem: copy.caseProblem, role: copy.caseRole, decisions: copy.caseDecisions, stack: copy.caseStack, results: copy.caseResults, learnings: copy.caseLearnings, gallery: copy.caseGallery };
  const url = absoluteUrl(href("project", locale, { slug: project.slug }));
  const schema = projectSchema({ title: project.title, summary: project.summary, image: absoluteUrl(project.image), year: project.year, url, category: project.category, technologies: project.technologies, extended: Boolean(extended) });
  const contact = href("contact", locale);
  return <><JsonLd data={schema}/><article><header className="project-hero section-shell"><nav className="breadcrumbs" aria-label={a11y.breadcrumbs}><Link href={href("home", locale)}>{nav.home}</Link><span>/</span><Link href={href("projects", locale)}>{nav.projects}</Link><span>/</span><span aria-current="page">{project.title}</span></nav><p className="eyebrow">{project.category} · {project.year}</p><h1>{project.title}</h1><p>{project.summary}</p><Cta href={contact}>{copy.similarCta}</Cta><div className="mode-link"><ModeLink className="text-link" index={modeIndex(locale)} locale={locale}>{modeCopy.viewInDesktop}</ModeLink></div></header><div className="project-cover section-shell"><Image src={project.image} alt={project.alt} fill fetchPriority="high" sizes="100vw"/></div><section className="section-shell case-grid"><aside><dl><div><dt>{copy.client}</dt><dd>{project.client}</dd></div><div><dt>{copy.location}</dt><dd>{project.location}</dd></div><div><dt>{copy.year}</dt><dd>{project.year}</dd></div><div><dt>{copy.status}</dt><dd><span className="status-inline">{project.status}</span></dd></div></dl></aside><div className="case-content"><section><p className="eyebrow">{common.tldr}</p><h2>{copy.solutionTitle}</h2><p>{project.solution}</p></section><section><h2>{copy.challengeTitle}</h2><p>{project.challenge}</p></section><section><h2>{copy.builtTitle}</h2><ul>{project.services.map((service) => <li key={service}>{service}</li>)}</ul></section><section><h2>{copy.technologiesTitle}</h2><table><thead><tr><th>{copy.areaHeader}</th><th>{copy.toolsHeader}</th></tr></thead><tbody><tr><td>{copy.implementation}</td><td>{project.technologies.join(", ")}</td></tr><tr><td>{copy.approach}</td><td>{copy.approachValue}</td></tr></tbody></table></section>{extended ? <CaseStudySections data={extended} labels={caseLabels}/> : null}</div></section><section className="section-shell final-cta"><div><p className="eyebrow">{common.nextStep}</p><h2>{copy.nextTitle}</h2></div><Cta href={contact}>{copy.nextCta}</Cta></section></article></>;
}

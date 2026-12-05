import Image from "next/image";
import type { LocalizedCaseStudy } from "@/content/projects";

/** Etiquetas de UI del caso (salen de `ui.project`, ya resueltas al idioma). */
export type CaseStudyLabels = {
  nav: string; problem: string; role: string; decisions: string; stack: string; results: string; learnings: string; gallery: string;
};

/** Secciones del caso en orden, con su ancla estable (`case-<clave>`). Solo las que tienen contenido. */
export function caseStudySections(data: LocalizedCaseStudy, labels: CaseStudyLabels) {
  return [
    { id: "case-problem", label: labels.problem, present: Boolean(data.problem) },
    { id: "case-role", label: labels.role, present: Boolean(data.role) },
    { id: "case-decisions", label: labels.decisions, present: data.decisions.length > 0 },
    { id: "case-stack", label: labels.stack, present: Boolean(data.stack) },
    { id: "case-results", label: labels.results, present: data.results.length > 0 },
    { id: "case-learnings", label: labels.learnings, present: Boolean(data.learnings) },
    { id: "case-gallery", label: labels.gallery, present: data.gallery.length > 0 },
  ].filter((section) => section.present);
}

/**
 * Secciones ampliadas de un caso de estudio (vista web). Índice interno con anclas y un `h2` por sección
 * (las decisiones llevan `h3`). Solo se monta si el proyecto declara `caseStudy`.
 */
export function CaseStudySections({ data, labels }: { data: LocalizedCaseStudy; labels: CaseStudyLabels }) {
  const sections = caseStudySections(data, labels);
  const has = (id: string) => sections.some((section) => section.id === id);
  return (
    <>
      <nav className="case-index" aria-label={labels.nav}>
        <ol>{sections.map((section) => <li key={section.id}><a href={`#${section.id}`}>{section.label}</a></li>)}</ol>
      </nav>
      {has("case-problem") && <section id="case-problem" className="case-section"><h2>{labels.problem}</h2><p>{data.problem}</p></section>}
      {has("case-role") && <section id="case-role" className="case-section"><h2>{labels.role}</h2><p>{data.role}</p></section>}
      {has("case-decisions") && (
        <section id="case-decisions" className="case-section">
          <h2>{labels.decisions}</h2>
          <ol className="case-decisions">{data.decisions.map((item) => <li key={item.title}><h3>{item.title}</h3><p>{item.body}</p></li>)}</ol>
        </section>
      )}
      {has("case-stack") && <section id="case-stack" className="case-section"><h2>{labels.stack}</h2><p>{data.stack}</p></section>}
      {has("case-results") && (
        <section id="case-results" className="case-section">
          <h2>{labels.results}</h2>
          <ul className="case-results">
            {data.results.map((item) => (
              <li key={item.label} className="panel"><div className="panel-body">
                {item.value ? <strong className="case-result-value">{item.value}</strong> : null}
                <span className="case-result-label">{item.label}</span>
                {item.note ? <small>{item.note}</small> : null}
              </div></li>
            ))}
          </ul>
        </section>
      )}
      {has("case-learnings") && <section id="case-learnings" className="case-section"><h2>{labels.learnings}</h2><p>{data.learnings}</p></section>}
      {has("case-gallery") && (
        <section id="case-gallery" className="case-section">
          <h2>{labels.gallery}</h2>
          <ul className="case-gallery">
            {data.gallery.map((item) => (
              <li key={item.src}><figure><Image src={item.src} alt={item.alt} width={1280} height={800} sizes="(max-width: 900px) 100vw, 760px"/>{item.caption ? <figcaption>{item.caption}</figcaption> : null}</figure></li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}

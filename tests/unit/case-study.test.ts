import { existsSync } from "node:fs";
import path from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { CaseStudySections } from "@/components/views/case-study";
import { type CaseStudyContent, caseStudyOf, hasCaseStudy, localizeCaseStudy, projects } from "@/content/projects";
import { locales } from "@/content/types";
import { osProjectDetail } from "@/lib/os-project-detail";
import { projectSchema } from "@/lib/project-schema";

const root = process.cwd();
const texts = (value: Record<string, unknown>) => locales.map((locale) => value[locale]);

/** Fixture de PRUEBA (no es contenido real del portafolio). */
const fixture: CaseStudyContent = {
  problem: { es: "Problema de prueba", en: "Test problem" },
  role: { es: "Rol de prueba", en: "Test role" },
  decisions: [
    { title: { es: "Decisión A", en: "Decision A" }, body: { es: "Cuerpo A", en: "Body A" } },
    { title: { es: "Decisión B", en: "Decision B" }, body: { es: "Cuerpo B", en: "Body B" } },
  ],
  stack: { es: "Stack de prueba", en: "Test stack" },
  results: [{ label: { es: "Métrica", en: "Metric" }, value: { es: "42", en: "42" }, note: { es: "Nota", en: "Note" } }, { label: { es: "Solo etiqueta", en: "Label only" } }],
  learnings: { es: "Aprendizaje de prueba", en: "Test learning" },
  gallery: [{ src: "/projects/placeholders/vaulto.svg", alt: { es: "Alt de prueba", en: "Test alt" }, caption: { es: "Pie", en: "Caption" } }],
};
const labels = { nav: "En este caso", problem: "Problema", role: "Mi rol", decisions: "Decisiones clave", stack: "Stack", results: "Resultados", learnings: "Aprendizajes", gallery: "Galería" };

describe("caseStudy de los proyectos reales (si existe, es válido)", () => {
  const withCase = projects.filter((project) => project.caseStudy);

  it("si existe, ningún campo está vacío en es/en, hay decisiones y la galería es válida", () => {
    for (const { slug, caseStudy } of withCase) {
      const study = caseStudy!;
      const flat = [study.problem, study.role, study.stack, study.learnings, ...study.decisions.flatMap((d) => [d.title, d.body]),
        ...study.results.flatMap((r) => [r.label, ...(r.value ? [r.value] : []), ...(r.note ? [r.note] : [])]),
        ...study.gallery.flatMap((g) => [g.alt, ...(g.caption ? [g.caption] : [])])];
      for (const text of flat) for (const value of texts(text)) expect(String(value).trim(), slug).not.toBe("");
      expect(study.decisions.length, slug).toBeGreaterThanOrEqual(1);
      for (const shot of study.gallery) {
        expect(existsSync(path.join(root, "public", shot.src)), `${slug}: ${shot.src}`).toBe(true);
        for (const value of texts(shot.alt)) expect(String(value).trim()).not.toBe("");
      }
    }
  });
});

describe("helpers con fixture", () => {
  it("caseStudyOf/hasCaseStudy: sin caso devuelven undefined/false", () => {
    expect(caseStudyOf({})).toBeUndefined();
    expect(caseStudyOf({ caseStudy: undefined })).toBeUndefined();
    expect(hasCaseStudy({})).toBe(false);
    expect(caseStudyOf({ caseStudy: fixture })).toBe(fixture);
    expect(hasCaseStudy({ caseStudy: fixture })).toBe(true);
  });

  it("localizeCaseStudy resuelve idioma y omite opcionales ausentes", () => {
    const en = localizeCaseStudy(fixture, "en");
    expect(en.problem).toBe("Test problem");
    expect(en.results[1]).toEqual({ label: "Label only" });
    expect(en.gallery[0]).toEqual({ src: "/projects/placeholders/vaulto.svg", alt: "Test alt", caption: "Caption" });
    expect(localizeCaseStudy(fixture, "es").decisions[0].title).toBe("Decisión A");
  });

  it("el detalle del SO tiene caseStudy si y solo si el modelo lo tiene, en ES y EN", () => {
    for (const project of projects) {
      for (const locale of locales) {
        const detail = osProjectDetail(project.slug, locale);
        if (!detail) continue; // fuera del catálogo autorizado del SO
        expect("caseStudy" in detail, `${project.slug}/${locale}`).toBe(hasCaseStudy(project));
        if (project.caseStudy) expect(detail.caseStudy).toEqual(localizeCaseStudy(project.caseStudy, locale));
      }
    }
  });
});

describe("JSON-LD", () => {
  const base = { title: "T", summary: "S", image: "https://x/i.png", year: "2026", url: "https://x/p", category: "C", technologies: ["A", "B"] };
  it("sin caso: CreativeWork sin author (igual que antes)", () => {
    const schema = projectSchema({ ...base, extended: false });
    expect(schema["@type"]).toBe("CreativeWork");
    expect(schema).not.toHaveProperty("author");
  });
  it("con caso: SoftwareApplication con author Person y el mismo @id", () => {
    const schema = projectSchema({ ...base, extended: true }) as { "@type": string; author: { "@type": string; "@id": string }; creator: { "@id": string } };
    expect(schema["@type"]).toBe("SoftwareApplication");
    expect(schema.author["@type"]).toBe("Person");
    expect(schema.author["@id"]).toBe(schema.creator["@id"]);
  });
});

describe("render de CaseStudySections con fixture", () => {
  const html = renderToStaticMarkup(createElement(CaseStudySections, { data: localizeCaseStudy(fixture, "es"), labels }));

  it("índice accesible con anclas a cada sección y encabezados jerárquicos", () => {
    expect(html).toContain('<nav class="case-index" aria-label="En este caso">');
    for (const id of ["problem", "role", "decisions", "stack", "results", "learnings", "gallery"]) {
      expect(html).toContain(`href="#case-${id}"`);
      expect(html).toContain(`id="case-${id}"`);
    }
    expect(html.match(/<h2>/g)).toHaveLength(7);
    expect(html.match(/<h3>/g)).toHaveLength(2);
    expect(html).not.toContain("<h1");
  });

  it("muestra textos, resultados con y sin valor, y la imagen con alt", () => {
    expect(html).toContain("Decisión A");
    expect(html).toContain("<strong class=\"case-result-value\">42</strong>");
    expect(html).toContain('alt="Alt de prueba"');
    expect(html).toContain("<figcaption>Pie</figcaption>");
  });

  it("omite las secciones sin contenido del índice", () => {
    const partial = renderToStaticMarkup(createElement(CaseStudySections, { data: { ...localizeCaseStudy(fixture, "es"), gallery: [], results: [] }, labels }));
    expect(partial).not.toContain("case-gallery");
    expect(partial).not.toContain("case-results");
  });
});

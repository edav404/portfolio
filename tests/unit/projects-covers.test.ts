import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  caseStudies, clientProjects, coverIsPlaceholder, coverOf, featuredCaseStudies, osProjectSlugs, ownProjects, placeholderCover, projectTitle, projects,
} from "@/content/projects";
import { thumbPath } from "@/lib/os/thumbs";

const root = process.cwd();
const withoutImage = projects.filter((project) => !project.image);

describe("portadas y placeholders", () => {
  it("los proyectos sin captura son los esperados y se publican igualmente", () => {
    expect(withoutImage.map((project) => project.slug).sort()).toEqual(["bot-recordatorios-ia", "encorely", "motila", "vaulto"]);
    expect(caseStudies).toHaveLength(projects.length);
    expect([...osProjectSlugs]).toEqual(projects.map((project) => project.slug));
  });

  it("cada proyecto sin captura tiene su SVG placeholder 1600x1000 con título, categoría y año", () => {
    for (const project of withoutImage) {
      const file = path.join(root, "public", placeholderCover(project.slug));
      expect(existsSync(file), file).toBe(true);
      const svg = readFileSync(file, "utf8");
      expect(svg).toContain('width="1600" height="1000"');
      expect(svg).toContain(project.year);
    }
    expect(readFileSync(path.join(root, "public/projects/placeholders/vaulto.svg"), "utf8")).toContain("Vaulto");
  });

  it("coverOf: la captura real manda y, sin ella, resuelve al placeholder", () => {
    expect(coverOf({ slug: "a", image: "/images/projects/a.png" })).toBe("/images/projects/a.png");
    expect(coverOf({ slug: "a" })).toBe("/projects/placeholders/a.svg");
    expect(coverIsPlaceholder({})).toBe(true);
    expect(coverIsPlaceholder({ image: "/x.png" })).toBe(false);
  });

  it("todos los casos tienen image y coverIsPlaceholder coherente", () => {
    for (const study of caseStudies) {
      const source = projects.find((project) => project.slug === study.slug)!;
      expect(study.image, study.slug).toBe(coverOf(source));
      expect(study.coverIsPlaceholder, study.slug).toBe(!source.image);
      if (!study.coverIsPlaceholder) expect(existsSync(path.join(root, "public", study.image)), study.image).toBe(true);
    }
  });

  it("la miniatura del SO de un placeholder es el propio SVG (sin WebP)", () => {
    expect(thumbPath(placeholderCover("vaulto"))).toBe("/projects/placeholders/vaulto.svg");
  });
});

describe("ownProjects / clientProjects", () => {
  it("own: personales y de autoría propia o cocreada; client: solo encargos", () => {
    const own = ownProjects();
    const clients = clientProjects();
    expect(own.map((project) => project.slug)).toEqual(expect.arrayContaining(["vaulto", "encorely", "motila", "bot-recordatorios-ia"]));
    expect(own.every((project) => project.kind === "personal" || ["own", "co-created"].includes(project.ownership))).toBe(true);
    expect(clients.every((project) => project.kind === "client")).toBe(true);
    expect(clients.length).toBeGreaterThan(0);
    expect(own.filter((project) => clients.includes(project))).toEqual([]);
    expect(own.length + clients.length).toBe(projects.length);
  });

  it("la portada muestra primero Vaulto y Encorely", () => {
    expect(featuredCaseStudies().slice(0, 2).map((project) => project.slug)).toEqual(["vaulto", "encorely"]);
    expect(projectTitle(featuredCaseStudies()[0], "es")).toBe("Vaulto");
  });
});

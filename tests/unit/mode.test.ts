import { describe, expect, it } from "vitest";
import { osProjectSlugs } from "@/content/projects";
import { MODE_COOKIE, buildModeIndex, modeCookie, modeTarget, readMode } from "@/lib/mode";
import { modeIndex } from "@/lib/mode-index";

const slug = osProjectSlugs[0];

describe("modeIndex", () => {
  it("cubre la portada y cada proyecto del catálogo, en ambos sentidos", () => {
    for (const locale of ["es", "en"] as const) {
      const { toOs, toWeb } = modeIndex(locale);
      expect(Object.keys(toOs)).toHaveLength(osProjectSlugs.length + 1);
      for (const [web, os] of Object.entries(toOs)) expect(toWeb[os]).toBe(web);
    }
  });
});

describe("modeTarget", () => {
  const es = modeIndex("es");
  const en = modeIndex("en");

  it("portada ↔ escritorio", () => {
    expect(modeTarget("/", "es", es, "os")).toBe("/os/");
    expect(modeTarget("/os/", "es", es, "web")).toBe("/");
    expect(modeTarget("/en/", "en", en, "os")).toBe("/en/os/");
    expect(modeTarget("/en/os/", "en", en, "web")).toBe("/en/");
  });

  it("caso ↔ ventana del SO en ES y EN", () => {
    expect(modeTarget(`/proyectos/${slug}/`, "es", es, "os")).toBe(`/os/proyectos/${slug}/`);
    expect(modeTarget(`/os/proyectos/${slug}/`, "es", es, "web")).toBe(`/proyectos/${slug}/`);
    expect(modeTarget(`/en/projects/${slug}/`, "en", en, "os")).toBe(`/en/os/projects/${slug}/`);
    expect(modeTarget(`/en/os/projects/${slug}/`, "en", en, "web")).toBe(`/en/projects/${slug}/`);
  });

  it("tolera la barra final ausente", () => {
    expect(modeTarget(`/proyectos/${slug}`, "es", es, "os")).toBe(`/os/proyectos/${slug}/`);
  });

  it("página sin equivalente: raíz del otro modo", () => {
    expect(modeTarget("/servicios/", "es", es, "os")).toBe("/os/");
    expect(modeTarget("/blog/", "es", es, "os")).toBe("/os/");
    expect(modeTarget("/en/about/", "en", en, "os")).toBe("/en/os/");
    expect(modeTarget("/no-existe/", "es", es, "web")).toBe("/");
    expect(modeTarget("/en/no-existe/", "en", en, "web")).toBe("/en/");
  });

  it("slug fuera del catálogo: raíz del otro modo", () => {
    expect(modeTarget("/proyectos/no-existe/", "es", es, "os")).toBe("/os/");
    expect(modeTarget("/os/proyectos/no-existe/", "es", es, "web")).toBe("/");
    const parcial = buildModeIndex("es", []);
    expect(modeTarget(`/proyectos/${slug}/`, "es", parcial, "os")).toBe("/os/");
  });
});

describe("cookie de modo", () => {
  it("se escribe con SameSite=Lax, un año y path=/", () => {
    expect(modeCookie("os")).toBe(`${MODE_COOKIE}=os; path=/; max-age=31536000; SameSite=Lax`);
  });
  it("se lee de document.cookie y descarta valores ajenos", () => {
    expect(readMode("a=1; edav_mode=os; b=2")).toBe("os");
    expect(readMode("edav_mode=web")).toBe("web");
    expect(readMode("edav_mode=otro")).toBeNull();
    expect(readMode("")).toBeNull();
  });
});

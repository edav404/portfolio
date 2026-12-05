import { inflateSync } from "node:zlib";
import { renderToBuffer } from "@react-pdf/renderer";
import { createElement } from "react";
import { describe, expect, it } from "vitest";
import { CvDocument } from "@/lib/cv/cv-document";
import { profile } from "@/content/profile";
import type { Locale } from "@/content/types";

/** Quita tildes y pasa a minúsculas para comparar textos. */
const fold = (text: string) => text.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/**
 * Texto visible de un PDF de react-pdf: descomprime los streams FlateDecode y lee las cadenas de los operadores
 * Tj/TJ (literales `(...)` y hexadecimales `<...>`). Las fuentes son las estándar de PDF (Helvetica, WinAnsi), así
 * que cada byte es un carácter latin1 y el texto es recuperable. Los enlaces (/URI) van aparte, en las anotaciones.
 */
function extractPdfText(pdf: Buffer) {
  const raw = pdf.toString("latin1");
  const pieces: string[] = [];
  for (const [, body] of raw.matchAll(/stream\r?\n([\s\S]*?)\r?\nendstream/g)) {
    let content: string;
    try { content = inflateSync(Buffer.from(body, "latin1")).toString("latin1"); } catch { continue; }
    for (const [, operand] of content.matchAll(/(\[[^\]]*\]|\((?:\\.|[^\\)])*\)|<[0-9a-fA-F\s]*>)\s*T[jJ]/g)) {
      let line = "";
      for (const [, literal, hex] of operand.matchAll(/\(((?:\\.|[^\\)])*)\)|<([0-9a-fA-F\s]*)>/g)) {
        if (hex !== undefined) line += Buffer.from(hex.replace(/\s/g, ""), "hex").toString("latin1");
        else if (literal !== undefined) line += literal.replace(/\\([nrtbf()\\]|[0-7]{1,3})/g, (_m, c: string) => (/^[0-7]/.test(c) ? String.fromCharCode(parseInt(c, 8)) : ({ n: "\n", r: "\r", t: "\t", b: "\b", f: "\f" } as Record<string, string>)[c] ?? c));
      }
      pieces.push(line);
    }
  }
  const uris = [...raw.matchAll(/\/URI\s*\(([^)]*)\)/g)].map((match) => match[1]);
  return { text: pieces.join(" "), uris };
}

/** Secuencias que parecen un teléfono: ≥ 7 dígitos con separadores, salvo rangos de años como «2019 - 2021». */
function phoneLike(text: string) {
  return [...text.matchAll(/\+?\d[\d ().-]{5,}\d/g)]
    .map((match) => match[0])
    .filter((chunk) => chunk.replace(/\D/g, "").length >= 7 && !/^(?:19|20)\d\d(?:\s*[-–]\s*|\s+)(?:19|20)\d\d$/.test(chunk.trim()));
}

/** El CV (react-pdf) se renderiza en ES y EN, sin teléfono ni WhatsApp. */
describe("CvDocument", () => {
  for (const locale of ["es", "en"] as Locale[]) {
    it(`renderiza el PDF en ${locale} sin datos de teléfono`, async () => {
      const element = createElement(CvDocument, { locale, siteUrl: "https://edav.com.co" }) as Parameters<typeof renderToBuffer>[0];
      const pdf = await renderToBuffer(element);
      expect(pdf.subarray(0, 5).toString("latin1")).toBe("%PDF-");
      expect(pdf.length).toBeGreaterThan(2000);

      const { text, uris } = extractPdfText(pdf);
      // Prueba de que la extracción funciona: el nombre del autor sí aparece en el texto descomprimido.
      expect(fold(text)).toContain(fold(profile.name));
      expect(uris.some((uri) => uri.startsWith("https://"))).toBe(true);

      const haystack = `${text}\n${uris.join("\n")}`;
      expect(fold(haystack)).not.toMatch(/whatsapp|wa\.me|telefono|phone|celular/);
      const digits = profile.contact.whatsapp.replace(/\D/g, "");
      expect(haystack.replace(/\D/g, "")).not.toContain(digits.slice(-10));
      expect(phoneLike(haystack)).toEqual([]);
    }, 30_000);
  }

  it("el detector de teléfonos distingue números de años", () => {
    expect(phoneLike("+57 305 395 9008")).not.toEqual([]);
    expect(phoneLike("3053959008")).not.toEqual([]);
    expect(phoneLike("2019 - 2021 y 2024")).toEqual([]);
  });
});

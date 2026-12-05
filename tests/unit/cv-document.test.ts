import { renderToBuffer } from "@react-pdf/renderer";
import { createElement } from "react";
import { describe, expect, it } from "vitest";
import { CvDocument } from "@/lib/cv/cv-document";
import { profile } from "@/content/profile";
import type { Locale } from "@/content/types";

/** El CV (react-pdf) se renderiza en ES y EN, sin teléfono ni WhatsApp. */
describe("CvDocument", () => {
  for (const locale of ["es", "en"] as Locale[]) {
    it(`renderiza el PDF en ${locale} sin datos de teléfono`, async () => {
      const element = createElement(CvDocument, { locale, siteUrl: "https://edav.com.co" }) as Parameters<typeof renderToBuffer>[0];
      const pdf = await renderToBuffer(element);
      expect(pdf.subarray(0, 5).toString("latin1")).toBe("%PDF-");
      expect(pdf.length).toBeGreaterThan(2000);
      // Los enlaces van como anotaciones sin comprimir: no debe aparecer wa.me ni el número.
      const raw = pdf.toString("latin1");
      expect(raw).not.toMatch(/wa\.me|whatsapp/i);
      expect(raw).not.toContain(profile.contact.whatsapp.replace(/\D/g, "").slice(-10));
    }, 30_000);
  }
});

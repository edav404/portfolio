import { profile } from "@/content/profile";
import { siteUrl } from "@/content/site";

type ProjectSchemaInput = {
  title: string; summary: string; image: string; year: string; url: string; category: string; technologies: string[];
  /** `true` si el proyecto tiene `caseStudy`. */
  extended: boolean;
};

/**
 * JSON-LD de un proyecto. Sin caso de estudio: `CreativeWork` (como siempre). Con él: `SoftwareApplication`
 * con `author` Person (mismo `@id` de persona que el resto del sitio).
 */
export function projectSchema(input: ProjectSchemaInput) {
  const person = { "@type": "Person", "@id": `${siteUrl}/#person`, name: profile.name };
  const base = {
    "@context": "https://schema.org", "@type": input.extended ? "SoftwareApplication" : "CreativeWork", name: input.title,
    creator: person, description: input.summary, image: input.image, dateCreated: input.year, url: input.url,
  };
  if (!input.extended) return base;
  return { ...base, author: person, applicationCategory: input.category, keywords: input.technologies.join(", ") };
}

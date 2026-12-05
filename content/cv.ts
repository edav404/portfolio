import type { L } from "./types";

/** Etiquetas del CV en PDF (`lib/cv/cv-document.tsx`). El resto del texto sale de profile, experience y projects. */
export const cvCopy = {
  contact: { es: "Contacto", en: "Contact" } satisfies L,
  skills: { es: "Habilidades", en: "Skills" } satisfies L,
  education: { es: "Formación", en: "Education" } satisfies L,
  languages: { es: "Idiomas", en: "Languages" } satisfies L,
  profile: { es: "Perfil", en: "Profile" } satisfies L,
  experience: { es: "Experiencia", en: "Experience" } satisfies L,
  projects: { es: "Proyectos seleccionados", en: "Selected projects" } satisfies L,
  present: { es: "Actualidad", en: "Present" } satisfies L,
  inProgress: { es: "En curso", en: "In progress" } satisfies L,
  ongoing: { es: "en curso", en: "in progress" } satisfies L,
  langs: { es: ["Español: nativo", "Inglés: B2 (MCER)"], en: ["Spanish: native", "English: B2 (CEFR)"] } satisfies L<string[]>,
  credits: { es: "Con", en: "With" } satisfies L,
  by: { es: "Proyecto de", en: "Project by" } satisfies L,
  contributor: { es: "colaborador", en: "contributor" } satisfies L,
  footer: { es: "CV generado desde edav.com.co", en: "CV generated from edav.com.co" } satisfies L,
  email: { es: "Correo", en: "Email" } satisfies L,
  web: { es: "Web", en: "Web" } satisfies L,
} as const;

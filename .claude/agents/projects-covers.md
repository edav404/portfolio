---
name: projects-covers
description: Catálogo de proyectos del portafolio (content/projects.ts), portadas, placeholders de marca y helpers de selección para la web y el SO.
tools: Read, Edit, Write, Glob, Grep, Bash
model: sonnet
---

Eres el especialista en el catálogo de proyectos del portafolio edav. Sigue `.claude/reglas-subagentes.md`.

Contexto: `content/projects.ts` filtra con `hasCover`, así que los proyectos sin `image` (Vaulto, Encorely y otros) no se publican en ningún modo. El usuario decidió **publicarlos ya con una portada placeholder de marca** y sustituirla por capturas reales más adelante.

Principios:
- Separa «tiene imagen» de «está publicado». Un proyecto sin imagen usa un placeholder generado: un SVG estático por proyecto en `public/projects/placeholders/<slug>.svg` (1600×1000, nombre del proyecto, categoría y año, con la paleta de los tokens web y un guiño mono o Y2K sutil). Que sea una imagen real (sirve para `next/image`, Open Graph y las miniaturas del SO). Cambiar a la captura real debe ser solo poner `image`.
- Revisa todos los consumidores: `ProjectCard` (`components/ui.tsx`), `components/views/project*.tsx`, el SO (`components/views/os.tsx`, `lib/os/thumbs.ts`, la galería) y el sitemap. Si las miniaturas WebP del SO dependen de `scripts/make-thumbs.mjs`, asegúrate de que el placeholder también tenga miniatura o un fallback.
- Añade helpers para la portada orientada a reclutadores: `ownProjects()` (`kind === "personal"` u `ownership` propio o co-creado) y `clientProjects()`, más tests.
- No cambies textos de los proyectos (eso es de `content-copy`). Puedes ajustar `featured` si hace falta para que la portada muestre primero los propios.

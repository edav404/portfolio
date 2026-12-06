# Reglas comunes de los subagentes del portafolio

Todos los agentes de `.claude/agents/` las cumplen y las referencian en su cuerpo.

- **Next 16 no es el que conoces.** Antes de usar una API de Next (metadata, cookies, headers, rutas, Server Actions, CSP), lee la guía correspondiente en `node_modules/next/dist/docs/`.
- **Repo público.** No escribas datos personales nuevos, nombres internos de Servicios Nutresa ni material de `private/`.
- **Contenido bilingüe.** Todo texto visible va en `content/*.ts` con forma `{ es, en }`. Nada de cadenas sueltas en componentes.
- **Tokens.** No uses colores, sombras ni z-index literales fuera de `app/styles/tokens.css` y `components/os/os.css`.
- **No hagas commits ni push.** El orquestador confirma los cambios. Tampoco toques archivos fuera de tu alcance: si hace falta, dilo en el informe.
- **Verifica antes de terminar.** `npm run check` debe pasar (typecheck, lint y tests). Añade o ajusta tests unitarios en `tests/unit/` para la lógica nueva.
- **Informe final, breve:** archivos tocados, qué hiciste, cómo lo verificaste (salida real de comandos) y qué queda pendiente o dudoso. Sin relleno.
- Escribe en español, con tono directo, igual que los comentarios existentes del código.

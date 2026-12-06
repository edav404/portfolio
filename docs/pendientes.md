# Pendientes

Lista viva de correcciones derivadas de la auditoría (`docs/auditoria.md` y anexos en `docs/auditoria/`).
Se actualiza al cerrar cada fase: marcar `[x]`, anotar el commit y mover lo que cambie de fase.

Severidad: 🔴 crítico · 🟠 importante · 🟡 menor. Los IDs remiten al anexo correspondiente.

## Decisiones tomadas (2026-11-21)

| # | Tema | Decisión |
|---|---|---|
| 1 | Rutas en inglés | Traducidas: `/en/projects/`, `/en/about/`…, mapeadas en `content/routes.ts` |
| 2 | URL de proyectos | `/proyectos/<slug>/` = página pública estable; `/os/proyectos/<slug>/` = ventana del escritorio compartible. La cookie solo recuerda la preferencia |
| 3 | Blog | Se publican los 2 artículos bilingües, **previa auditoría SEO propia de cada artículo** y aplicando sus mejoras |
| 4 | framer-motion | Se elimina; arrastre propio con Pointer Events (más alternativa sin arrastre, WCAG 2.5.7) |
| 5 | Años de experiencia | Contar desde 2020 (Dávila & Trujillo Abogados); preferir "desde 2020" a una cifra |
| 6 | Posicionamiento | "Desarrollador Full Stack y de automatización" en todo el sitio (sustituye "diseño web") |
| 7 | Asistente | Clippy por defecto, diez agentes elegibles y descarte persistente. El sonido empieza activo en perfiles nuevos. |
| 9 | "Diseño web y UX/UI" | Se mantiene como uno de los servicios; no es el posicionamiento |
| 10 | Cifras de `content/profile.ts` | Derivarlas de `content/` (p. ej. nº de proyectos de cliente) en la Fase 3 |
| 8 | MCP | Context7 y Firecrawl solo cuando sea estrictamente necesario (consumo de créditos). Perplexity no instalado |

## Fase 2 — Dependencias y fixes críticos

Cerrada en la rama `fase/2-dependencias-fixes` (commits `a172005`…). Notas: la CSP sigue en Report-Only hasta revisar la consola en todas las vistas (pasar `CSP_ENFORCE` a `true`); también se resolvieron SEC-08 (`.gitignore`), UX-06 (botón flotante) y se quitó `app/loading.tsx` (ocultaba la portada sin JS).

- [x] 🟡 DEP-01 Actualizaciones minor/patch (React 19.3.x, `@types/*`). Majors fuera (DEP-02)
- [x] 🟡 DEP-03 / MAS-05 Quitar framer-motion (arrastre propio provisional en `RetroClippy`)
- [x] 🟡 DEP-04 `engines` + `.nvmrc` (Node 24)
- [x] 🟠 PERF-02 / MAS-09 Sacar `RetroClippy` del 404
- [x] 🟠 COD-01 Servicios por slug desde `content/services.ts`; leer `?servicio=`; añadir "Automatización"
- [x] 🔴 SEO-01 / UX-01 / ARQ-01 / PERF-01 Portada `/` con contenido real en el HTML inicial; el selector deja de bloquear
- [x] 🟠 UX-02 CV (ES/EN), correo, LinkedIn y GitHub visibles
- [x] 🟠 SEO-04 Sitemap con barra final · SEO-05 sin `lastModified` inventado
- [x] 🟠 SEO-06 Publicar el blog (2 artículos) con auditoría SEO por artículo y mejoras aplicadas
- [x] 🟠 Redirecciones 301 del WordPress antiguo (anexo 07; ojo `/portfolio/green-holds/` → CIA SUR)
- [x] 🟠 CNT-01 Posicionamiento "Full Stack y automatización" · CNT-02 / COD-02 / UX-07 cifras desde `content/` y "desde 2020"
- [x] 🟠 SEC-01 IP del cliente tras Cloudflare (`CLIENT_IP_HEADER`) + frontera de confianza documentada
- [x] 🟠 SEC-02 CSP en Report-Only (probar hidratación, JSON-LD, imágenes, audio) y restringir hosts de Last.fm
- [x] 🟡 SEC-03 Comprobar `Origin` / `Sec-Fetch-Site` en `/api/contact`
- [x] 🟡 SEC-05 / SEC-06 Rate limiter (inundación de claves) y uptime en `/api/health`
- [x] 🟡 Formulario: `Retry-After` en 429, no gastar cuota global si falla SMTP, sanear log SMTP, timeout de lectura, `localStorage` en `try/catch`
- [x] 🟠 INF-01 `.dockerignore`: excluir `private/` y `content/*` que no sean `.ts`
- [x] 🟡 INF-02 / INF-09 / INF-10 Caché de build, logs y documentación de despliegue
- [x] 🟠 A11Y-03 / A11Y-04 Foco visible y bordes de campo con contraste suficiente
- [x] 🟠 A11Y-05 Quitar la live region de la BIOS
- [x] 🟡 PERF-04 `priority` deprecado en Next 16
- [x] 🟡 DX-03 Ignorados · `next-env.d.ts` cambia al compilar: decidir si se versiona

## Revisiones pendientes del usuario (de la Fase 2)

- [ ] Portada `/` (vista web + botón "Abrir EDAV Desktop 98") y `/?view=retro`
- [ ] `docs/seo-blog.md`: mejoras aplicadas a los 2 artículos; títulos con sufijo "| edav"
- [ ] `docs/seguridad-proxies.md`: elegir escenario Cloudflare/Traefik (se cierra en la Fase 8)
- [x] CSP en enforcement (`CSP_ENFORCE` por defecto; `CSP_REPORT_ONLY=1` en build la devuelve a Report-Only). Verificada con `npm run csp:check` (10 vistas, asistente, audio, protector) y en CI. Pendiente en producción: confirmar que Cloudflare/Coolify no inyectan scripts (p. ej. Rocket Loader/analytics) que la política bloquearía.
- [ ] Fase 3: revisar la traducción EN (`content/*.ts`, `ui.ts`, `pages.ts`), el orden de proyectos destacados en portada, el texto "Asistente de configuración de proyecto" y el diseño visual en navegador (fondo de interiores más claro, selector de idioma)
- [ ] Formulario: honeypot, 422 y envío SMTP real; escritorio completo en navegador

## Fase 3 — Arquitectura compartida, tokens e i18n

Implementada en la rama `fase/3-arquitectura-i18n` (diseño y resultados en `docs/arquitectura-rutas.md`). Pendiente: **P9, publicar el inglés** (cambiar solo `content/publication.ts` tras revisar la traducción) y su verificación a través de Cloudflare. SEO-02/03: falta la imagen social por defecto (`public/og/default-{es,en}.png`, recurso de diseño). Se vigila `experimental.globalNotFound` en cada actualización de Next (smoke de 404 global).

- [x] 🟡 Derivar las cifras de `content/profile.ts` (decisión 10)

- [x] 🟠 Árbol de rutas concreto (idioma × variante × caché) antes de tocar layouts
- [x] 🟠 ARQ-02 / UI-02 Route groups con layouts propios y `data-theme`; eliminar `body:has()`
- [x] 🟠 ARQ-05 / SEO-09 / A11Y-08 i18n: ES sin prefijo, EN bajo `/en/` con slugs traducidos, `lang` correcto, `content/ui.ts`, `content/routes.ts`
- [x] 🟠 CNT-03 / COD-06 `/sobre-mi` y demás vistas desde `content/`; migrar `data/` → `content/`
- [x] 🟠 UI-03 Tokens: base + temas `xp` y `classic` (264 hex, 52 sombras, 22 z-index a consolidar) · COD-11 · UI-12 CSS muerto
- [x] 🟠 PERF-05 / COD-10 / UI-08 `next/font` en lugar de `@import`
- [x] 🟠 SEO-02 / SEO-03 Helper `buildMetadata` (OG, canonical, alternates) e imagen social por defecto
- [x] 🟠 DX-01 Tests (Vitest) + CI (GitHub Actions) + Renovate/Dependabot · DX-02 scripts
- [x] 🟡 COD-03 `featured` · COD-04 duplicación · COD-05 código muerto · COD-12 README · UX-10 mezcla ES/EN
- [x] 🟡 PERF-06 CSS único de 70 KB bloqueante · A11Y-13 contraste de texto

## Fase 4 — SO con ventanas

Implementada en la rama `fase/4-os-ventanas` (diseño en `docs/arquitectura-os.md`, QA en `docs/qa-os.md`). Corte O9 hecho: la portada solo enlaza a `/os/` (`/en/os/`) y `/?view=retro` redirige con 307. Pendiente de la fase: la prueba por el borde real (Cloudflare/Coolify, purga) y lo que sigue en «Pendientes del usuario».

- [x] 🟠 ARQ-03 Dividir `desktop-shell.tsx`; `lib/os/window-reducer.ts` puro
- [x] 🟠 ARQ-04 / UX-04 URL ↔ ventana (`/os/proyectos/<slug>/`), proyectos como ventana
- [x] 🟠 UI-01 Cromo XP Luna real (hoy es Windows 98)
- [x] 🟠 A11Y-01 / A11Y-02 / UX-08 Ventanas `dialog` no modal, Menu Button, `toolbar`, foco al abrir y al cerrar, Escape
- [x] 🟠 A11Y-06 Contenido tabulable detrás del boot y del selector
- [x] 🟠 PERF-07 Arrastre sin re-renderizar el escritorio
- [x] 🟠 UI-04 Escala de z-index · UI-05 rejilla móvil · UX-05 modo "XP Pocket"
- [x] 🟡 A11Y-14 Alternativa al arrastre (mover/restablecer) · A11Y-11 / A11Y-12 / A11Y-15
- [x] 🟡 UI-07 controles falsos · UI-09 / PERF-08 CRT desactivado por defecto · UI-10 iconos · UI-11 logo · UI-13 audio
- [x] 🟡 COD-07 / COD-08 / COD-09 / PERF-09 límites server/client, `template.tsx`
- [x] 🟡 UX-11 Descubribilidad · galería única con filtros y badges de crédito (lmilo con enlace, jdicans sin enlace)

### Pendientes del usuario (Fase 4)

- [ ] Revisión visual del SO en navegador real (escritorio y Pocket, ES y EN) y de la portada con el nuevo enlace «Abrir EDAV OS»
- [ ] Decisión Q6: ¿se publican en el SO los 4 proyectos sin portada? (por defecto, solo los 13)
- [ ] Decisión Q16: ¿el gesto Atrás del sistema en Pocket debe recorrer también las apps locales? (por defecto, no)
- [ ] Decisión Q17: ¿el redirect de `?view=retro` debe dejar un destino limpio en vez de `/os/?view=retro`? Y cuándo pasar de 307 a 308
- [ ] 17 proyectos: añadir portada a los 4 que no la tienen (y `node scripts/make-thumbs.mjs` al añadir cualquiera)
- [ ] Prueba por el borde real (Cloudflare/Coolify: `Vary`, purga por URL y etiqueta), lector de pantalla, WebKit/Firefox, gesto Atrás físico y táctil real (ver `docs/arquitectura-os.md` §13)

## Fase 5 — Dos modos: web y escritorio

Implementada en la rama `fase/5-dos-modos` a partir de `docs/auditoria/08-dos-modos-2026-12-04.md` (decisiones: reclutador primero, web limpia con guiños Y2K, interruptor siempre visible). **Se abandona la ruta `/classic` (M3):** el sitio público *es* el modo web y todo el XP vive en `/os/`.

- [x] 🔴 C1 Contacto por POST nativo sin JS (303 localizado, multipart, validación nativa) · mismo envío en la web y en el SO
- [x] 🟠 I1 / I2 Un solo lenguaje visual en la web (tokens limpios, `Panel`; CSS de la web fuera de `/os`) y marca «edav»
- [x] 🟠 I3 / UX-03 / A11Y-16 Interruptor simétrico web ↔ escritorio a la página equivalente, preferencia en la cookie `edav_mode`
- [x] 🟠 I4 Portada para reclutador: productos propios, clientes, experiencia; servicios en segundo plano
- [x] 🟠 I5 Vaulto, Encorely, Motila y el bot publicados con portada provisional de marca (17 proyectos)
- [x] 🟠 I6 Imagen social `public/og/default-{es,en}.png` (`scripts/make-og.mjs`)
- [x] 🟠 I7 CSP en enforcement (ver Fase 2) · I8 Fase 4 cerrada en commits por bloque
- [x] 🟠 `/os` con `noindex`; páginas públicas indexables
- [x] 🟡 M1 FAQ de plantilla eliminada · M4 / M5 / M6 icono de ayuda, `debug.log`, README
- [x] 🟡 Protector de pantalla «edav rebotando» en `/os` (5 min, configurable, comando `screensaver`)
- [ ] 🟡 CNT-04 Servicios con URL propia (sin cambios en esta fase)

### Pendientes del usuario (Fase 5)

- [ ] Aprobar los textos ES/EN de `docs/textos-fase5.md`
- [ ] Capturas reales para las 4 portadas provisionales (Vaulto, Encorely, Motila, bot). Hoy el SVG muestra el rótulo en inglés («MOBILE APP») también en ES
- [ ] Confirmar que Motila y el bot de recordatorios deben quedar publicados (Vaulto y Encorely ya estaban decididos)
- [ ] En producción: comprobar que Cloudflare/Coolify no inyectan scripts que la CSP bloquearía
- [ ] Revisión visual en navegador real de la portada nueva, el interruptor y el protector

## Fase 6 — Lanzamiento (plan: `docs/plan-fases-6-8.md`)

> Desde el 2026-12-05 la numeración cambia: la antigua «Fase 8 · Despliegue» se adelanta aquí, y Mascotas y Pulido pasan a la Fase 7. Las listas de abajo, con su número antiguo, siguen siendo el detalle de esos temas.

Implementada en la rama `fase/6-lanzamiento` (local, sin publicar). PR de las Fases 4 y 5: edav404/portfolio#2.

- [x] Portadas provisionales con tecnologías neutras en idioma (sin «Mobile app» en ES; Motila es web)
- [x] Herramientas de despliegue: `npm run deploy` (API de Coolify, `--dry-run`, secretos enmascarados), smoke y `csp:check` contra URL remota, runbook `docs/despliegue-fase6.md`
- [x] Casos de estudio: modelo `caseStudy`, vistas web y SO, JSON-LD `SoftwareApplication`, guion `docs/entrevista-casos.md` (sin contenido hasta la entrevista)
- [x] Revisión del inglés en `docs/revision-en.md` (72 cambios propuestos, sin aplicar)
- [x] CV: ya existía (react-pdf en `/cv/…pdf`, enlaces en web y SO); ahora sin teléfono y a una columna apta para ATS
- [x] E2E intermitente «[en · recarga en cada paso] abrir A (push)»: no se perdía el push, `verify()` miraba la URL tras 700 ms fijos y con CPU cargada el commit del router tarda más (reproducido 6/10 con `E2E_CPU_THROTTLE=4`). Ahora espera la URL antes de observar
- [ ] Despliegue real: crear `private/coolify.env`, fusionar el PR #2, `npm run deploy`, verificar en producción
- [ ] Entrevista de Vaulto y Encorely, capturas reales y carga de `caseStudy`
- [ ] Aprobar filas de `docs/revision-en.md` y aplicarlas; enviar el sitemap a Search Console
- [ ] `docs/auditoria/02-ui-ux-tokens.md` UX-02 obsoleto (el CV ya se enlaza)

## Fase 6 (antigua) — Mascotas → ahora Fase 7

- [x] 🟠 MAS-01 Usar los sprites, animaciones y sonidos de `clippyjs`. Cargar bajo demanda solo el agente elegido.
- [ ] 🟠 MAS-02 Textos bilingües · MAS-03 descarte persistente · MAS-04 live region moderada
- [ ] 🟠 UI-06 / A11Y-17 La mascota no tapa contenido ni el foco · MAS-07 z-index
- [ ] 🟡 MAS-06 Mover con teclado y sin arrastre · MAS-08 bus de eventos de ventanas · MAS-10
- [ ] 🟡 A11Y-07 Globo y notificaciones · búsqueda estilo Rover (ES/EN) · guion para reclutadores
- [ ] 🟠 MAS-11 Confirmar condiciones de publicación de los recursos de los agentes. El aviso del repositorio distingue el código MIT de los recursos de terceros. Los diez agentes están disponibles en la versión local.
- [ ] 🟡 Confirmar plazo de respuesta "menos de 24 h" del guion

## Fase 7 (antigua) — Pulido rendimiento / accesibilidad / SEO → ahora Fase 7

- [ ] 🟠 PERF-03 Optimización de imágenes (quitar `unoptimized`, `sharp` en Docker)
- [ ] 🟠 SEO-07 Quitar FAQ plantillada · SEO-08 JSON-LD completo (Person `@id`, WebSite, BreadcrumbList)
- [ ] 🟠 SEO-10 `llms.txt` y `llms-full.txt` bilingües generados desde `content/`
- [ ] 🟠 Hreflang recíprocos y sitemap con alternates
- [ ] 🟡 SEO-11 robots · SEO-12 404 · SEO-13 autoría en The Brant · SEO-14 estado fijo
- [ ] 🟡 CNT-05 meta descriptions · CNT-06 títulos de posts · CNT-07 enlazado interno · CNT-09 keywords
- [ ] 🟡 CNT-08 Revisar si se autoriza nombrar el programa y el área de Servicios Nutresa
- [ ] 🟡 A11Y-09 pausa de movimiento · A11Y-10 formulario · PERF-10 / PERF-11 transiciones y caché

## Fase 8 (antigua) — Despliegue y cierre → ahora Fase 6

- [ ] 🟠 INF-07 Cloudflare Tunnel hacia HTTPS de Traefik; DNS-01 si 80/443 cerrados
- [ ] 🟠 SEC-01 Traefik `trustedIPs` o `CLIENT_IP_HEADER` verificados en el servidor real
- [ ] 🟡 INF-03 superficie del runtime · INF-04 · INF-08 HSTS a 1 año y luego `includeSubDomains`
- [ ] 🟡 DNS, SMTP, Last.fm y checklist del anexo 05

## Fuera de fases

- [ ] Perplexity MCP no instalado (opcional)

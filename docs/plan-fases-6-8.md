# Plan de implementación · Fases 6 a 8

> Fecha: 2026-12-05 · Base: rama `fase/5-dos-modos` (commit `9a8049b`) · Estado: **borrador para aprobar**

Las 8 propuestas del cierre de la Fase 5 se reparten en tres fases. Esta numeración sustituye a la de `docs/pendientes.md`: la antigua «Fase 6 · Mascotas», «Fase 7 · Pulido» y «Fase 8 · Despliegue» se reubican así:

| Fase | Propuestas | Qué absorbe del roadmap anterior |
|---|---|---|
| **6 · Lanzamiento** | 1 despliegue · 2 casos de estudio · 3 revisión del inglés · 4 CV en PDF | Antigua Fase 8 (despliegue y cierre) |
| **7 · Mascotas y pulido** | 5 mascotas del escritorio · 6 rendimiento, accesibilidad y SEO | Antiguas Fases 6 y 7 |
| **8 · Servicios y extras** | 7 servicios con URL propia · 8 nuevos guiños en `/os` | CNT-04 y la lista «Fuera de fases» |

**Forma de trabajo (igual que en la Fase 5):** Opus coordina y los subagentes Sonnet de `.claude/agents/` hacen el trabajo. Cada fase lleva una rama `fase/N-…`, commits por bloque, `npm run check` + build + smoke + E2E, una revisión de Codex al final y un informe de cierre. Se respetan las reglas de `.claude/reglas-subagentes.md`: repo público, contenido `{ es, en }` y nada de `private/`.

---

## Fase 6 · Lanzamiento

**Objetivo:** que edav.com.co sirva las Fases 4 y 5 y, sobre esa base, añadir los casos de estudio de Vaulto y Encorely, un inglés revisado y un CV descargable.

### Decisiones tomadas (2026-12-05)

| Tema | Decisión |
|---|---|
| Despliegue | Claude abre los PR, los fusiona cuando el CI está en verde y despliega en Coolify por API. El token vive en `private/` y nunca se versiona |
| Casos de estudio | Solo Vaulto y Encorely, a partir de una entrevista corta por proyecto. Ninguna cifra inventada; textos ES/EN para aprobar |
| Inglés | Pasada de un subagente con un diff para que el usuario lo apruebe; después, verificación en producción |
| CV | Generado desde `content/`: ES y EN, solo el email público y enlaces, sin teléfono ni dirección |
| Motila y el bot | Se quedan publicados. El rótulo de su portada provisional se traduce en ES hasta que lleguen las capturas |
| Textos de la Fase 5 | Se despliegan tal cual y se ajustan en un despliegue posterior |

### Paso 0 · Preparación

- [ ] Rama `fase/6-lanzamiento` creada desde `fase/5-dos-modos`.
- [ ] Portadas provisionales: el rótulo («MOBILE APP» → «APP MÓVIL», etc.) se localiza por idioma. Hoy el SVG es único; hace falta una variante ES/EN o quitar el texto del SVG. Agente: `projects-covers`.
- [ ] **Del usuario:** guardar en `private/coolify.env` (ignorado por git) la URL del panel de Coolify, un token de API con permiso de despliegue y el UUID de la aplicación. Si Cloudflare se va a purgar por API, añadir también un token con permiso «Cache Purge» limitado a la zona.

### Paso 1 · Despliegue (propuesta 1)

1. **PR** `fase/4-os-ventanas` → `main` y, después, `fase/5-dos-modos` → `main` (o un solo PR de la Fase 5 si ya contiene la 4). Cada PR lleva un resumen, una checklist y el informe de la fase. Se fusiona solo con el CI en verde.
2. **Variables en Coolify** (las revisa el usuario): `SMTP_*`, `CONTACT_RECIPIENT`, credenciales de Last.fm y `CLIENT_IP_HEADER`/`trustedIPs` (SEC-01). No hace falta `CSP_REPORT_ONLY`: la CSP sale bloqueante.
3. **Desplegar** por la API de Coolify y esperar a que `/api/health/` responda en producción.
4. **Verificar desde fuera** (agente `qa-verifier`, adaptando los scripts para que acepten una URL remota):
   - Smoke contra `https://edav.com.co`: sitemap, redirecciones, 404 y páginas EN.
   - `csp:check` contra producción para descartar scripts inyectados por Cloudflare (Rocket Loader, Web Analytics, Email Obfuscation). Si aparece alguno, se desactiva en Cloudflare o se añade su hash; nunca se abre `script-src` sin más.
   - Cabeceras sin duplicados entre Next, Traefik y Cloudflare: HSTS, `Vary`, `Cache-Control`, `_rsc`.
   - HTML y RSC en ambos órdenes de calentamiento (prueba de borde de `docs/arquitectura-os.md` §13), y purga de Cloudflare tras desplegar.
   - Envío real del formulario de contacto, con y sin JS, y llegada del correo.
   - Imagen OG con validadores (LinkedIn Post Inspector) y portada de Last.fm en `/os`.
5. **Plan de vuelta atrás:** redesplegar en Coolify la imagen anterior, que ya está identificada antes de desplegar.
6. Pendientes de la antigua Fase 8 que se cierran aquí si el servidor lo permite: INF-07 (túnel de Cloudflare hacia Traefik), SEC-01 e INF-08 (HSTS a un año). Lo que dependa de acceso SSH queda como tarea del usuario con instrucciones.

### Paso 2 · Casos de estudio de Vaulto y Encorely (propuesta 2)

1. **Entrevista** (una por proyecto, unas 10 preguntas en el chat):
   - Qué problema resuelve y para quién; por qué lo construiste.
   - Tu rol y el tamaño del equipo.
   - Tres decisiones técnicas o de producto clave y sus alternativas descartadas.
   - Stack y arquitectura en dos líneas.
   - Resultados verificables (usuarios, descargas, rendimiento, estado actual), sin inventar ni redondear.
   - Qué harías distinto y qué sigue.
   - Capturas o vídeos disponibles y si el código o la app son públicos.
2. **Modelo de datos:** añadir a `content/projects.ts` un bloque opcional `caseStudy` tipado: `problem`, `role`, `decisions[]`, `stack`, `results[]`, `learnings`, `gallery[]`, todos `{ es, en }`. Tests de forma y de que no haya campos vacíos. Agente: `projects-covers`.
3. **Vista web:** plantilla de caso de estudio en `/proyectos/<slug>/`, con un índice lateral, resultados destacados y galería con texto alternativo. Agente: `ui-theme`.
4. **Vista escritorio:** la ventana del proyecto en `/os` muestra el mismo contenido en pestañas. Agente: `os-apps`.
5. **SEO:** JSON-LD `CreativeWork`/`SoftwareApplication` con autor `Person` y metadatos propios. Agente: `seo-meta`.
6. **Capturas reales** sustituyen las portadas provisionales de Vaulto y Encorely (`node scripts/make-thumbs.mjs`).
7. Textos en `docs/casos-de-estudio.md` para aprobar antes del commit final.

### Paso 3 · Revisión del inglés (propuesta 3)

> El inglés ya está publicado desde el commit `17941c2` (P9). Esto es una revisión de calidad, no una activación.

1. El agente `content-copy` revisa todo el EN de `content/*.ts`: tono natural, vocabulario de reclutamiento técnico, coherencia con los textos nuevos y con los casos de estudio.
2. Entrega `docs/revision-en.md` en formato antes → después con el motivo de cada cambio. Se aplica solo lo aprobado.
3. Verificación en producción: `hreflang` recíproco, `sitemap.xml` con alternates, `lang="en"`, slugs EN y 404 EN.
4. **Del usuario:** enviar el sitemap en Google Search Console y revisar la cobertura de las páginas EN.

### Paso 4 · CV en PDF (propuesta 4)

1. **Fuente única:** `content/profile.ts`, `content/experience.ts` y los proyectos destacados. No se duplica texto.
2. **Generación:** una página de impresión interna (por ejemplo `/cv/print?lang=es`, con `noindex`, fuera del sitemap) con estilo limpio a juego con la web. Un script `scripts/make-cv.mjs` la imprime a PDF con Edge o Chrome headless por CDP, el mismo patrón que los E2E.
3. **Salida:** `public/cv/emmanuel-davila-cv-{es,en}.pdf`, versionados. Un test comprueba que el PDF no esté desfasado respecto a `content/` (hash de la fuente embebido en los metadatos). Se añade un script `npm run cv`.
4. **Datos personales:** nombre, rol, ciudad, `contacto@edav.com.co`, web, GitHub y LinkedIn. Sin teléfono ni dirección.
5. **Enlaces:**
   - Web: botón «Descargar CV» en la portada (hero), en Sobre mí y en Contacto.
   - Escritorio: icono `CV.pdf` en el escritorio de `/os`.
   - Evento sin cookies si hay analítica.
6. Una página A4 por idioma si cabe; dos como máximo. Texto seleccionable, apto para ATS (sin columnas complejas ni texto en imágenes).

### Paso 5 · Cierre de la Fase 6

- [ ] QA completo (`qa-verifier`) y revisión de Codex; corregir sus hallazgos.
- [ ] Segundo despliegue con los pasos 2 a 4 y verificación en producción.
- [ ] Actualizar `docs/pendientes.md` (nueva numeración) y escribir el informe de cierre.
- [ ] Ajustar los textos de la Fase 5 si el usuario pidió cambios.

**Criterios de hecho:** producción sirve las Fases 4 y 5, CSP sin violaciones en el dominio real, correo de contacto recibido, dos casos de estudio aprobados en ES/EN, inglés revisado y dos PDF descargables y sincronizados.

---

## Fase 7 · Mascotas y pulido (propuestas 5 y 6)

> Se concreta con `/sin-supuestos` al cerrar la Fase 6. Esto es el alcance de partida.

**Mascotas del escritorio (propuesta 5)**
- MAS-02 textos bilingües · MAS-03 descarte persistente · MAS-04 live region moderada.
- UI-06 / A11Y-17: la mascota no tapa contenido ni el foco · MAS-07 z-index dentro de la escala `--z-os-*`.
- MAS-06: mover con teclado y sin arrastre · MAS-08 bus de eventos de ventanas · MAS-10.
- A11Y-07: globo y notificaciones · búsqueda estilo Rover (ES/EN) · **guion para reclutadores** (recorrido guiado por proyectos y CV).
- MAS-11: confirmar las condiciones de publicación de los recursos de los agentes (código MIT frente a recursos de terceros).
- Confirmar el plazo de respuesta «menos de 24 h» del guion.

**Pulido (propuesta 6)**
- Core Web Vitals medidos en producción (LCP, INP, CLS) con un presupuesto en CI.
- PERF-03: optimización de imágenes (quitar `unoptimized`, `sharp` en Docker) · PERF-10 / PERF-11.
- SEO-08: JSON-LD completo (Person `@id`, WebSite, BreadcrumbList) · SEO-10 `llms.txt` bilingüe · SEO-11 a SEO-14.
- CNT-05 a CNT-09: meta descriptions, títulos de posts, enlazado interno y keywords · CNT-08 nombrar el programa y el área de Servicios Nutresa solo si se autoriza.
- Accesibilidad: lector de pantalla (NVDA y VoiceOver), A11Y-09 pausa de movimiento, A11Y-10 formulario.
- Navegadores: WebKit/Safari y Firefox, y táctil real con el gesto Atrás.

**Preguntas a resolver al empezar:** qué mascota es la predeterminada, si la mascota aparece también en el modo web, hasta dónde llega el guion para reclutadores y qué herramienta de analítica sin cookies usar (o ninguna).

---

## Fase 8 · Servicios y extras (propuestas 7 y 8)

> También se concreta con `/sin-supuestos` al cerrar la Fase 7.

**Servicios con URL propia (propuesta 7, CNT-04)**
- Una página por servicio (`/servicios/<slug>/` y su equivalente EN) con problema, entregables, proceso, proyectos relacionados, preguntas frecuentes reales (no de plantilla) y CTA.
- Metadatos y JSON-LD `Service`, enlaces desde la portada y desde los casos de estudio; equivalencia de ruta con el escritorio.

**Nuevos guiños en `/os` (propuesta 8)**
- Ideas de partida para elegir: más protectores de pantalla, comandos ocultos en la terminal, un «Buscaminas» propio, papeleras con proyectos archivados, logros desbloqueables, sonidos del sistema y un modo noche Luna.
- Ninguno puede recrear juegos o recursos de terceros; todo debe ser original.

---

## Propuestas y pendientes a considerar al cerrar cada fase

| Origen | Pendiente | Cuándo revisarlo |
|---|---|---|
| Fase 5 | Aprobar o ajustar `docs/textos-fase5.md` | Cierre de la Fase 6 |
| Fase 5 | Capturas reales de Motila y del bot | Cuando el usuario las tenga |
| Fase 4 | Q16: Atrás en Pocket por apps locales · Q17: destino de `?view=retro` y paso de 307 a 308 | Fase 7 |
| Fase 3 | Vigilar `experimental.globalNotFound` en cada actualización de Next | Cada fase |
| Fase 2 | `docs/seo-blog.md` y escenario Cloudflare/Traefik de `docs/seguridad-proxies.md` | Fase 6 (despliegue) |
| Auditorías | Hecho: la del 2026-12-04 en `docs/auditoria/08-dos-modos-2026-12-04.md`; la del 2026-11-26 (intermedia, superada) solo en local | — |
| Ideas futuras | Blog con más artículos, testimonios verificados con enlace, página «Uses»/setup y un modo oscuro de la web | Después de la Fase 8 |

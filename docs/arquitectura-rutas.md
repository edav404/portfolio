# Arquitectura de rutas e i18n (Fase 3)

Diseño del arquitecto de rutas (rama `fase/3-arquitectura-i18n`, Next.js 16.4.6, App Router).
Citas a la documentación de Next relativas a `node_modules/next/dist/docs/01-app/`.

## 0. Decisiones

| # | Decisión | Respaldo |
|---|---|---|
| D1 | **Dos layouts raíz por idioma con route groups**: `app/(es)/layout.tsx` (`<html lang="es">`) y `app/(en)/en/layout.tsx` (`<html lang="en">`). Sin `app/[lang]`. | `03-api-reference/03-file-conventions/route-groups.md` ("multiple root layouts"); `layout.md` §Root Layout |
| D2 | **Slugs traducidos = carpetas reales** (`(en)/en/(site)/projects/`, `about/`, `now/`…): una URL, un archivo, sin rewrites. | `route-groups.md` |
| D3 | **Sin `proxy.ts`** en la Fase 3 ni después: ninguna URL pública redirige por `Accept-Language` ni cookie. | `02-guides/cdn-caching.md`; auditoría §6 (Codex) |
| D4 | **`data-theme` en el wrapper del layout anidado**, no en `<html>`: `(site)` → `classic`, `os` → `xp`; base en `:root`. Temas nunca anidados. | UI-02; `not-found.md` |
| D5 | **Solo se cruza de layout raíz al cambiar de idioma.** Público ↔ `/os` comparte layout raíz (navegación suave). | `route-groups.md` §Caveats; `layout.md` |
| D6 | **Todo lo público es SSG**: `generateStaticParams` + `dynamicParams = false`. Dinámicos solo `api/*` y el catch-all 404. | `dynamicParams.md`; `generate-static-params.md` |
| D7 | **`content/routes.ts` es la fuente única** de canonical, hreflang, sitemap, selector de idioma, enlaces internos y `llms.txt`. Código puro, usable en cliente. | anexo 04 §4.1 |
| D8 | **`buildMetadata` devuelve siempre el `openGraph` completo** (la metadata se fusiona en superficie). El layout raíz no define `canonical` ni `openGraph`. | `generate-metadata.md` §Merging |
| D9 | **Hreflang en `<head>` y alternates en el sitemap entran en la Fase 3** con las URLs EN; la Fase 7 verifica y añade `lastModified`. | `01-metadata/sitemap.md` |

**Descartado: `app/[lang]` + `proxy.ts`.** ES sin prefijo obliga a reescribir todas las peticiones, redirigir `/es/*` y mapear slugs traducidos (tres tablas paralelas); el proxy debe ir delante de la caché de Cloudflare; `trailingSlash` + rewrites queda sin probar; y con D1 el locale ya es estático por carpeta. Coste de D1: páginas finas duplicadas (~10 líneas), protegidas por un test de paridad. La opción `i18n` de `next.config` es del Pages Router.

## 1. Árbol de rutas

○ estático · ● SSG · ƒ dinámico. Archivos relativos a `app/`.

| URL ES | URL EN | Archivo ES / EN | Tema | Indexable | Render | Fase |
|---|---|---|---|---|---|---|
| `/` | `/en/` | `(es)/(site)/page.tsx` / `(en)/en/(site)/page.tsx` | classic | Sí (ES = x-default) | ○ | F3 |
| `/proyectos/` | `/en/projects/` | `…/proyectos/` / `…/projects/` | classic | Sí | ○ | F3 |
| `/proyectos/<slug>/` | `/en/projects/<slug>/` (mismo slug) | `…/[slug]/page.tsx` | classic | Sí | ● (`dynamicParams=false`, hoy falta) | F3 |
| `/servicios/` | `/en/services/` | `…/servicios/` / `…/services/` | classic | Sí | ○ | F3 |
| `/servicios/<slug>/` | `/en/services/<slug-en>/` | `…/[slug]/` | classic | Sí | ● | F5 (CNT-04) |
| `/sobre-mi/` | `/en/about/` | `…/sobre-mi/` / `…/about/` | classic | Sí | ○ | F3 |
| `/blog/` | `/en/blog/` | `…/blog/` ×2 | classic | Sí | ○ | F3 |
| `/blog/<slug-es>/` | `/en/blog/<slug-en>/` | `…/blog/[slug]/` ×2 | classic | Sí | ● | F3 |
| `/ahora/` | `/en/now/` | `…/ahora/` / `…/now/` | classic | Sí | ○ (Last.fm desde el cliente) | F3 |
| `/contacto/` | `/en/contact/` | `…/contacto/` / `…/contact/` | classic | Sí | ○ (`?servicio=` en cliente) | F3 |
| `/classic/` | `/en/classic/` | `…/(site)/classic/` ×2 | classic | No (canonical → home, fuera del sitemap) | ○ | F5 |
| `/os/` | `/en/os/` | `(es)/os/` / `(en)/en/os/` | xp | No (`noindex, follow`) | ○ | F4 |
| `/os/proyectos/<slug>/` | `/en/os/projects/<slug>/` | `…/os/…/[slug]/` | xp | No | ● | F4 |
| `/?view=retro` | `/en/?view=retro` | mismo HTML que `/` | classic + overlay xp | canonical `/` | ○ | **307** a `/os/?view=retro` (hecho en O9, `lib/redirects.ts` `osRedirects`); sin la query, la portada sigue en 200 |
| 404 | 404 bajo `/en/` | `(site)/[...missing]/page.tsx` + `(site)/not-found.tsx` por idioma | classic | `noindex` | ƒ (`force-dynamic`) | F3 |
| `/api/*` | — | `api/*/route.ts` | — | No | ƒ | existen |
| `/cv/*.pdf` | — | `cv/[file]/route.ts` | — | Sí | ● | existe |
| `/sitemap.xml`, `/robots.txt` | — | `sitemap.ts`, `robots.ts` | — | — | ○ | F3 (alternates) / F7 |
| `/llms.txt`, `/llms-full.txt` | — | route handlers `force-static` | — | — | ○ | F7 |
| URLs WordPress | — | `lib/redirects.ts` (308) | — | — | — | existen; ninguna `source` choca con `/en/*` (test) |

Las URLs con extensión quedan fuera de `trailingSlash`. Slugs de proyecto iguales en ES/EN; los de posts se traducen.

## 2. Estructura de `app/`

```
app/
  (es)/
    layout.tsx              ← raíz ES: rootMetadata("es"); <Document locale="es">
    (site)/
      layout.tsx            ← <SiteShell locale="es">: div data-theme="classic" + Header · main · Footer
      template.tsx · not-found.tsx · [...missing]/page.tsx (force-dynamic; notFound())
      page.tsx · proyectos/ · proyectos/[slug]/ · servicios/ · sobre-mi/ · blog/ · blog/[slug]/ · ahora/ · contacto/
      classic/ (F5) · servicios/[slug]/ (F5)
    os/ (F4)                ← <OsShell>: data-theme="xp"; sin Header/Footer; noindex
  (en)/en/
    layout.tsx              ← raíz EN
    (site)/ … projects/ · services/ · about/ · blog/ · now/ · contact/
    os/ (F4)
  api/ · cv/[file]/ · sitemap.ts · robots.ts · icon.svg
components/shell/{document,site-shell,language-switch}.tsx
components/views/{home,projects,project,services,about,blog,post,now,contact,not-found}.tsx  ← reciben `locale`
content/{routes,ui,pages}.ts · lib/metadata.ts · lib/i18n/{pages,links,locale-context}.ts(x) · lib/fonts.ts
```

Las páginas de `app/` son adaptadores finos (params → `locale`, `slug`) que definen sus exports en el propio archivo (análisis estático de Next):

```tsx
// app/(en)/en/(site)/projects/[slug]/page.tsx
import { ProjectView, projectMetadata, projectParams } from "@/components/views/project";
export const dynamicParams = false;
export function generateStaticParams() { return projectParams(); }
export async function generateMetadata({ params }: PageProps<"/en/projects/[slug]">) { return projectMetadata("en", (await params).slug); }
export default async function Page({ params }: PageProps<"/en/projects/[slug]">) { return <ProjectView locale="en" slug={(await params).slug} />; }
```

### 2.1 `data-theme` (contrato para CSS)

- `<html>` sin tema; tokens base en `:root`.
- `(site)/layout.tsx`: `<div class="theme-root" data-theme="classic">` a altura completa. En F3 `classic` reproduce el aspecto actual; en F5 cambian los valores, no los nombres.
- `os/layout.tsx` (F4): `data-theme="xp"`, `position: fixed; inset: 0`. Sustituye a `body:has(.desktop-os)`.
- (Retirado en O9) Overlay de `/?view=retro`: `createPortal(…, document.body)` con `data-theme="xp"`; bloqueo de scroll con `html[data-os-open]`, no `:has()`.
- Reglas: todo lo temático por custom properties en `[data-theme="…"]`; sin selectores descendientes del tipo `[data-theme] .x`; sin `:has()` para temas; temas no anidados; los portales llevan su propio `data-theme`.

### 2.2 Coste de cruzar layouts raíz

Solo al cambiar de idioma (selector ES↔EN, con `prefetch={false}`): recarga completa, aceptable porque es deliberada y las páginas son estáticas. Enlaces EN que apunten a rutas ES se evitan con `localizeInternalHref` y un test. Público ↔ `/os` y `/classic` no cruzan.

### 2.3 404 por idioma

`[...missing]/page.tsx` llama a `notFound()` antes de cualquier Suspense → status 404 con la navegación del idioma; `force-dynamic` evita entradas ISR por URL aleatoria. Sin canonical en el 404 (SEO-12). Respaldo si falla el spike: `global-not-found` (experimental, no localizado).

## 3. `proxy.ts`: no

Nada que reescribir (D1/D2); sin redirección por `Accept-Language` (Googlebot, x-default, caché de Cloudflare); la cookie de preferencia (F5) la lee el cliente tras hidratar y ofrece/navega a `/os/`. El aviso "View in English" es un componente cliente descartable (F5). Si algún día hace falta un proxy, su `matcher` excluye `_next`, `api`, `cv` y archivos con extensión.

## 4. Contenido de rutas, microcopy y metadata

### 4.1 `content/routes.ts`

Puro (no importa contenido ni lee env).

```ts
export const routes = {
  home:      { es: "/",                     en: "/en/" },
  projects:  { es: "/proyectos/",           en: "/en/projects/" },
  project:   { es: "/proyectos/[slug]/",    en: "/en/projects/[slug]/" },
  services:  { es: "/servicios/",           en: "/en/services/" },
  about:     { es: "/sobre-mi/",            en: "/en/about/" },
  blog:      { es: "/blog/",                en: "/en/blog/" },
  post:      { es: "/blog/[slug]/",         en: "/en/blog/[slug]/" },
  now:       { es: "/ahora/",               en: "/en/now/" },
  contact:   { es: "/contacto/",            en: "/en/contact/" },
  service:   { es: "/servicios/[slug]/",    en: "/en/services/[slug]/",    since: 5 },
  os:        { es: "/os/",                  en: "/en/os/",                 since: 4, indexable: false },
  osProject: { es: "/os/proyectos/[slug]/", en: "/en/os/projects/[slug]/", since: 4, indexable: false },
  classic:   { es: "/classic/",             en: "/en/classic/",            since: 5, indexable: false },
} as const satisfies Record<string, RouteDef>;

export const publishedLocales: readonly Locale[] = ["es", "en"];   // P9 hecho (antes ["es"])
export function href(key, locale, params?): string;           // lanza en build si falta un parámetro
export function alternates(key, params?): Partial<Record<Locale, string>>;  // omite idiomas no publicados
export function hreflangMap(key, params?): Record<string, string>;          // + "x-default" = es
export function matchPath(pathname): { key, locale, params } | null;
export const ogLocale = { es: "es_CO", en: "en_US" };
export const intlLocale = { es: "es-CO", en: "en-US" };
```

Parámetros: `string` (igual en ambos idiomas) o `Partial<L>` (p. ej. slug de post). Anclas y query se añaden fuera (`href("contact", l) + "?servicio=wordpress"`).

### 4.2 Servidor

- `lib/i18n/pages.ts` → `publicPages()`: enumeración única de páginas indexables (`{ key, params, alternates }`), consumida por sitemap, selector de idioma, tests de paridad y `llms.txt`. `buildLanguageIndex()` → mapa ruta actual → equivalente (lo calcula `(site)/layout.tsx` y lo pasa al `LanguageSwitch`).
- `lib/i18n/links.ts` → `localizeInternalHref(esHref, locale)` para los enlaces del cuerpo de los posts.

### 4.3 `content/ui.ts` y `content/pages.ts`

- `ui.ts`: solo microcopy (a11y, nav, idioma, footer, etiquetas de proyecto y estado, post, formulario con códigos de error, 404, SO). `uiFor(locale, section)` devuelve la sección resuelta.
- `pages.ts`: SEO y cabeceras de cada página estática indexadas por `RouteKey` (incluye FAQs de servicios).
- Los componentes cliente **nunca** importan `ui.ts`/`pages.ts`/`posts.ts` enteros: el servidor resuelve y pasa strings por props. `LocaleProvider` solo transporta el `Locale`.
- API de contacto: responde `{ ok: false, code }` y el cliente traduce el código; el asunto del correo sigue en ES.

### 4.4 `lib/metadata.ts`

- `rootMetadata(locale)`: `metadataBase`, `title { default, template: "%s | Emmanuel Dávila" }`, descripción, autores. **Sin** canonical ni openGraph.
- `buildMetadata({ locale, route, params, title, absoluteTitle?, description, image?, type?, article?, index?, canonicalTo? })` devuelve siempre: `alternates` (canonical propio + idiomas publicados + `x-default`), `openGraph` completo (`url` propio, `title`, `locale`, `alternateLocale`, imágenes, campos de artículo), `twitter`, y `robots` noindex cuando `index === false` o el idioma aún no está publicado.
- Imagen OG por defecto: estáticas `public/og/default-{es,en}.png` (1200×630, recurso de diseño pendiente); mientras falten, se omite `images`. Proyectos usan su portada.
- JSON-LD `Person` (`@id …/#person`) en `Document`; `inLanguage` y fechas con `intlLocale`.

## 5. Plan de migración

| Paso | Qué | Criterio de aceptación |
|---|---|---|
| P0 | Línea base: `next build` + snapshot (status, Location, `lang`, title, canonical, `og:url`) de cada URL del sitemap y de cada `source` de redirección | Dos ejecuciones idénticas |
| P1 | `content/routes.ts` + `tests/unit/routes.test.ts` | Paths ES = URLs de P0; barra final; sin colisiones; sin choque con redirecciones; `matchPath(href(...))` ida y vuelta; `alternates` omite no publicados |
| P2 | Estructura: `git mv` a `app/(es)/(site)/…`, `Document`, `SiteShell`, `template`, 404 catch-all (con spike previo: `icon.svg` en ambos layouts, 404 real del catch-all, 404 de slug desconocido, `sitemap`/`robots` siguen ○) | Mismo conjunto de URLs que P0; 200 en todo el sitemap; WP en 308 de un salto; `/no-existe/` 404 con `noindex` y `lang="es"`; `/?view=retro` funciona; tsc/lint/tests pasan |
| P3 | `lib/metadata.ts` en páginas ES; fuera canonical/OG del layout raíz | Canonical = P0; `og:url`/`og:title` propios (SEO-02); 404 sin canonical (SEO-12) |
| P4 | `content/ui.ts` + `content/pages.ts` (ES/EN); vistas en `components/views/*` con `locale`; `LocaleProvider`; `Intl` por idioma; contacto con códigos | Texto ES visible = P0 salvo cambios intencionados; sin literales ES en JSX de vistas/header/footer; ningún cliente importa `ui.ts`/`pages.ts` |
| P5 | `data-theme` (`SiteShell` classic, overlay por portal xp, `html[data-os-open]`); CSS sin `body:has()`; `next/font` en `lib/fonts.ts` | Sin `:has()` de tema; sin cambios visuales no previstos; sin `@import` de Google Fonts |
| P6 | Árbol EN `app/(en)/en/…` con su 404 | Test de paridad de archivos; `/en/x/` con `lang="en"`; `/en/no-existe/` 404 EN; EN con noindex mientras no esté publicado |
| P7 | Selector de idioma, `localizeInternalHref`, `/en/?view=retro` | Enlace de idioma a la equivalente exacta; ningún `href` interno EN fuera de `/en/` (salvo `/cv/`, `/api/`, externos) |
| P8 | `sitemap.ts` desde `publicPages()` con `alternates.languages` | Reciprocidad; x-default = ES; sin `/os`, `/classic`, 404; toda `<loc>` da 200 sin redirección |
| P9 | El usuario revisa el EN → `publishedLocales = ["es","en"]` | Hreflang en ambas versiones; EN en sitemap; sin noindex en EN |

Smoke test `scripts/smoke-routes.mjs` contra `next start` (status, `lang`, canonical propio, hreflang recíproco), añadido al CI.

### Riesgos

| Riesgo | Mitigación |
|---|---|
| Cambiar una URL ES existente | Test P1(a) contra P0; P2 mueve sin renombrar |
| Conflictos entre agentes | P2 con `app/` congelado; CSS no toca layouts; fuentes en `lib/fonts.ts` |
| 308 cacheadas para siempre | La Fase 3 no añade redirecciones permanentes; provisionales con 307 |
| Caché de Cloudflare | HTML estático con `s-maxage` largo: purgar en cada despliegue si hay "Cache Everything"; no quitar `_rsc` de la clave |
| `dynamicParams` olvidado | Test: toda página con `[` exporta `dynamicParams = false` y `generateStaticParams` |
| Dos idiomas en el bundle cliente | Regla: el cliente no importa `ui.ts`/`pages.ts`/`posts.ts` |
| `next/font` duplicado | Definición única en `lib/fonts.ts` |

## 6. Sitemap

- **Fase 3:** generado desde `publicPages()`, una entrada por URL e idioma publicado con `alternates.languages` + `x-default`; excluye `/os`, `/classic`, 404, `/api`, CV; `lastModified` solo en blog/posts.
- **Fase 7:** `lastModified` real, `/servicios/<slug>/`, `robots.ts` (SEO-11), `X-Robots-Tag` en CV, `llms.txt` desde `publicPages()`, validación en Search Console.

## 7. Preguntas abiertas (recomendación)

| # | Pregunta | Recomendación |
|---|---|---|
| 1 | ¿Adelantar hreflang y alternates del sitemap a la Fase 3? | Sí: EN sin hreflang manda señales confusas; F7 verifica |
| 2 | Tema de las páginas públicas en F3 | `classic` con los valores actuales |
| 3 | ¿Qué es `/classic/`? | Entrada simétrica a `/os/` para el selector (F5), canonical → `/`, fuera del sitemap |
| 4 | 404 por idioma | Catch-all `force-dynamic`; `global-not-found` solo si falla el spike |
| 5 | Canonical de `/os/*` | `noindex, follow` con canonical propio |
| 6 | Proxy en `/` según cookie | No; el cliente lee la cookie |
| 7 | Aviso "View in English" | Sí, cliente y descartable (F5), nunca redirección |
| 8 | `?servicio=` en EN | Mantenerlo |
| 9 | Slugs de servicio traducidos (F5) | `slug` ES como id estable + `urlSlug: L` para la URL |
| 10 | ¿EN por páginas o de una vez? | De una vez, tras revisión del usuario; hasta entonces noindex |
| 11 | ¿`/en/os/`? | Sí |
| 12 | Imagen OG por defecto | Estática por idioma en `public/og/` (recurso pendiente) |
| 13 | `x-default` | ES |
| 14 | Vistas compartidas | `components/views/` |

## 8. Revisión de Codex (aprobado con cambios)

Veredicto: estructura válida, sin bloqueos críticos. Cambios incorporados al diseño:

| # | Observación | Cambio |
|---|---|---|
| 1 🟠 | "`notFound()` antes de Suspense → 404" depende de que no haya empezado el streaming en todo el árbol (también boundaries superiores); `force-dynamic` no garantiza el status (`not-found.md`, `streaming.md`) | El **spike de 404 es condición obligatoria antes de P2**: comprobar el **status inicial** (no solo la UI) en ES y EN, en el catch-all y en slugs rechazados por `dynamicParams=false`. Repetir al añadir `loading.tsx`, Suspense o layouts asíncronos. Alcance: "404 de páginas capturadas", no de cualquier petición |
| 2 🟠 | La regla "toda página con `[` exporta `dynamicParams=false`" contradice el catch-all | Tres contratos: páginas de catálogo finito (`generateStaticParams` + `dynamicParams=false`); catch-all 404 (excepción, `force-dynamic`); route handlers (contrato propio). Un slug rechazado puede acabar en el catch-all: no suponer qué `not-found` renderiza |
| 3 🟠 | Mitigación de Cloudflare incompleta para RSC | P8/P9: prueba a través de Traefik + Cloudflare calentando HTML y luego RSC/prefetch (y al revés): status, `Content-Type`, idioma, `Cache-Control`, `Vary`, sin intercambio HTML/RSC. Conservar `rsc`, `next-router-prefetch` y `_rsc` en la clave; respetar `Cache-Control` (`cdn-caching.md`) |
| 4 🟠 | El smoke contra `next start` no prueba el artefacto desplegado (`node server.js` standalone) | Segundo smoke contra la imagen Docker final: páginas, PDF, icono, fuente, JS/CSS y un recurso de `public/`; después, repetir en el dominio |
| 5 🟡 | P5 no explica cómo sustituir lo que hoy calcula `body` (color, fondo, tipografía, pseudoelementos) ni el ocultamiento de cabecera y pie en el escritorio | P5 traslada esas propiedades al wrapper temático y sustituye explícitamente el ocultamiento del shell; verificar overlay, foco, cierre y restauración del scroll |
| 6 🟡 | `publicPages()` mezcla indexables con equivalencias de idioma | Un inventario de rutas disponibles con dos vistas: equivalencias de idioma (incluye `noindex`) y sitemap/hreflang (aplica publicación e indexabilidad). Navegación EN revisable antes de P9 |
| — | Simplificación | EN como `app/en/layout.tsx` (raíz directa bajo `en`), sin el grupo `(en)` |

Pendiente de verificar (especulativo): status final de slugs rechazados y archivos inexistentes; reglas reales de Cloudflare y purga; HTML antiguo que referencia chunks retirados (valorar `deploymentId`); `/_next/...` y `/api/x-inexistente/` no tienen 404 localizado garantizado.

## 9. Resultado del spike de 404

Worktree desechable sobre `d58085b`, `next build` + `node .next/standalone/server.js` (con `public/` y `.next/static` copiados como en el `Dockerfile`). Estructura: `app/(es)/layout.tsx` (raíz ES) + `(es)/(site)/{layout,not-found,template}.tsx` + `[...missing]/page.tsx` (`force-dynamic`, `notFound()`), todas las páginas ES movidas a `(site)` (`proyectos/[slug]` con `dynamicParams = false`), y `app/en/layout.tsx` (raíz EN) + `en/(site)/{layout,page,not-found}.tsx` + `[...missing]` + `projects/[slug]` (`dynamicParams = false`). Status medido con `curl -I` y con `curl` completo (coinciden siempre). "HTML inicial" = lo que devuelve el servidor; "con JS" = DOM tras hidratar (Edge headless `--dump-dom`).

### 9.1 Variante del diseño (catch-all por idioma)

| URL | Status | HTML inicial | Con JS | Conclusión |
|---|---|---|---|---|
| `/no-existe/` | 404 | `<html id="__next_error__">`, `<body>` vacío, sin `lang`; `noindex`; icono | `lang="es"`, 404 ES dentro de Header/Footer, `data-theme="classic"` | Status correcto; UI solo en cliente |
| `/proyectos/no-existe/` | 404 | igual (error shell) | igual que arriba (ES) | El slug rechazado por `dynamicParams=false` cae en el catch-all ES |
| `/en/no-existe/` | 404 | error shell, sin `lang` | `lang="en"`, 404 EN en su shell | Correcto con JS |
| `/en/projects/no-existe/` | 404 | error shell | `lang="en"`, 404 EN | Correcto con JS |
| `/api/x-inexistente/` | 404 | error shell (HTML) | 404 ES | El catch-all ES captura `/api/*` desconocido |
| `/cv/otro.pdf` | 404 | error shell (HTML) | 404 ES | Lo captura el catch-all (el route handler tiene `dynamicParams=false`) |
| `/_next/static/x.js` | 404 | error shell (HTML) | — | Un chunk inexistente renderiza una página completa (coste por petición; `Cache-Control: private, no-store`) |
| `/foo.png` | 404 | error shell (HTML) | 404 ES | Igual |
| `/icon.svg`, `/sitemap.xml`, `/robots.txt` | 200 | — | — | Siguen ○; `<link rel="icon">` presente en `<head>` de `/` y `/en/` |
| `/`, `/en/`, `/proyectos/cia-sur/`, `/en/projects/cia-sur/` | 200 | `lang` correcto, `data-theme="classic"` en el wrapper | — | Dos layouts raíz funcionan |

**Hallazgo principal.** En Next 16.4.6, cualquier `notFound()` lanzado desde una página produce status 404 y `noindex` correctos, pero el SSR del árbol falla hasta la raíz y Next responde el *error shell* (`app-render.js`, `getErrorRSCPayload`): HTML sin `lang` ni contenido, y la UI de `not-found.tsx` (localizada, dentro de su shell) solo aparece al hidratar desde el payload RSC. Se reprodujo en todas las colocaciones probadas: catch-all `force-dynamic`, página estática que llama a `notFound()`, `not-found.tsx` hermano de la página, en el grupo `(site)` y en la raíz del layout de idioma. **No es nuevo**: en producción hoy `/proyectos/no-existe/` ya sale así (`lang: null` en `tests/fixtures/routes-baseline.json`). Lo que sí funciona en SSR es el 404 **sin ruta** (`/_not-found` prerenderizado): hoy `/no-existe/` sale con `lang="es"` y el catch-all del diseño lo empeoraría.

### 9.2 Alternativa `global-not-found` (experimental)

`experimental.globalNotFound: true` + `app/global-not-found.tsx` (documento propio con `base.css` y `site.css`): `/_not-found` vuelve a ser ○ y todo lo que no casa con ninguna ruta sale **renderizado en servidor**: 404, `<html lang>` fijo, `noindex`, icono, hoja de estilos y `<title>` propio. Se comprobó también que un slug rechazado por `dynamicParams=false` **sin** catch-all cuenta como "sin ruta" y va al global, y que `/_next/static/x.js` vuelve al 404 `text/plain` de Next. Limitación: no es localizable. El componente puede ser dinámico, pero las cabeceras que recibe son solo `host, user-agent, accept, x-forwarded-*`: no hay ruta de la petición sin `proxy.ts` (descartado por D3).

Variante híbrida medida (global + solo el catch-all EN):

| URL | Status | HTML inicial | Responde |
|---|---|---|---|
| `/no-existe/`, `/proyectos/no-existe/`, `/api/x-inexistente/`, `/cv/otro.pdf`, `/foo.png` | 404 | `lang="es"`, UI completa en SSR, `noindex`, icono, CSS | `global-not-found` |
| `/en/no-existe/`, `/en/projects/no-existe/` | 404 | error shell; con JS, `lang="en"` y 404 EN | catch-all EN |
| `/_next/static/x.js` | 404 | `text/plain` | Next (sin render) |

### 9.3 Corrección propuesta al diseño (antes de P2)

1. **ES: sin catch-all.** Sustituir `(es)/(site)/[...missing]` por `app/global-not-found.tsx` + `experimental.globalNotFound` (§1 fila 404 y §2.3). Contenido en ES con un enlace breve a `/en/` ("English version"), `data-theme="classic"` en su propio wrapper (no pasa por `SiteShell`: necesita su propio Header/Footer ligero o ninguno), sin canonical. Cubre también `/api/*`, `/cv/*` y archivos de `public/` inexistentes, estático (○) y sin render por petición.
2. **EN: mantener `app/en/(site)/[...missing]` + `not-found.tsx`** (status 404 + `noindex` garantizados; UI EN tras hidratar). Alternativa más simple si se prefiere SSR completo: sin catch-all EN y un `global-not-found` bilingüe (pierde el shell EN).
3. **`(es)/(site)/not-found.tsx` sigue haciendo falta** solo para `notFound()` explícitos dentro de páginas ES; con `dynamicParams=false` en todo el catálogo no queda ninguno, pero se conserva como red.
4. **Criterios de aceptación ajustados.** P2: `/no-existe/` y `/proyectos/no-existe/` → 404, `noindex` y `lang="es"` **en el HTML inicial** (lo da el global). P6: `/en/no-existe/` → 404 y `noindex` en el HTML inicial; `lang="en"` y UI EN se verifican **con navegador** (el HTML inicial es el error shell). El smoke de rutas debe distinguir ambos casos.
5. **Riesgo nuevo:** `globalNotFound` es experimental (desde 15.4). Fijarlo en un test de humo (`/no-existe/` con `lang="es"` en SSR) para detectar regresiones al actualizar Next; si desaparece, el plan B es el catch-all ES del diseño original (status correcto, UI solo con JS).
6. Sigue vigente §8.1: repetir estas mediciones al añadir `loading.tsx`, Suspense o layouts asíncronos.

## 10. Cambios intencionados en la línea base (`tests/fixtures/routes-baseline.json`)

| Paso | URLs | Campo | Antes → después | Motivo |
|---|---|---|---|---|
| P2 | `/no-existe/` | title, canonical, og:url | título por defecto, canonical y `og:url` de la portada → "Página no encontrada \| Emmanuel Dávila", sin canonical ni `og:url` | `global-not-found` (§9.3, SEO-12) |
| P2 | `/proyectos/no-existe/` | lang, title, canonical, og:url | `lang` null (error shell) → `"es"`; resto igual que la fila anterior | El slug rechazado por `dynamicParams=false` lo atiende `global-not-found` en SSR |
| P3 | `/proyectos/`, `/servicios/`, `/sobre-mi/`, `/ahora/`, `/contacto/` | og:url | `https://edav.com.co/` → su propia URL | `buildMetadata` devuelve `openGraph` completo (D8, SEO-02) |
| P3 | 13 × `/proyectos/<slug>/` | og:url | ausente → su propia URL | Igual |
| P4 | `/servicios/` | title | "Servicios de desarrollo Full Stack y automatización \| Emmanuel Dávila" (69) → "Servicios Full Stack y de automatización \| Emmanuel Dávila" (58) | Títulos SEO desde `content/pages.ts` (≤ 60 caracteres) |
| P4 | `/sobre-mi/` | title | "Sobre mí — Desarrollador Full Stack y de automatización \| Emmanuel Dávila" (73) → "Sobre mí: desarrollador Full Stack \| Emmanuel Dávila" (52) | Igual |
| P4 | `/ahora/` | description (fuera del snapshot) | descripción corta → la de `content/pages.ts` | Igual |
| Lote Codex/QA tras P8 | `/sobre-mi/` | texto visible (fuera del snapshot) | "jul de 2026 – dic de 2026" → "jul 2026 – dic 2026" (raya entre espacios finos U+2009) | Fechas cortas por idioma (QA O3, `formatPeriod`) |
| Lote Codex/QA tras P8 | 404 EN (`/en/<ruta inexistente>/`) | texto visible tras hidratar (fuera del snapshot) | se quita "Versión en español" del cuerpo; el 404 ES no lo mostraba | Redundante con el selector de la cabecera (QA O1) |
| P9 | 22 × `/en/…` (sitemap) | entradas nuevas | — → 200, `lang="en"`, canonical y `og:url` propios | El EN entra en el sitemap (22 → 44 URLs). Las 22 URLs ES y las 18 redirecciones no cambian en ningún campo medido |
| O9 | `/`, `/en/` | texto visible (fuera del snapshot) | botón «Abrir EDAV Desktop 98» → enlace real «Abrir EDAV OS» a `/os/` (`/en/os/`) con `prefetch={false}`; pie: «Modo escritorio (EDAV OS)» como enlace a `/os/` | Corte O9 |
| O9 | `/?view=retro`, `/en/?view=retro` | status, Location | 200 (overlay) → 307 a `/os/?view=retro` y `/en/os/?view=retro` | Corte O9 (fuera del snapshot; `scripts/smoke-routes.mjs` bloque 8) |

Sin más cambios en status, `Location`, `lang`, `<title>` ni canonical de las 22 URLs del sitemap ni de las 18 redirecciones. La portada conserva su título absoluto (62 caracteres, excepción deliberada). En P4 el texto visible (y `aria-label`/`alt`/`placeholder`/`title`) de las 23 páginas medidas es idéntico al de P3. `npm run smoke` lo vigila contra el servidor standalone (CI incluido).

## 11. Resultado de P6–P8

### 11.1 P6: árbol EN

Estructura (simplificación de §8: sin grupo `(en)`):

```
app/en/
  layout.tsx                ← raíz EN: rootMetadata("en"); <Document locale="en">; importa styles/base.css; los layouts `(site)` importan styles/site.css
  (site)/
    layout.tsx · template.tsx   ← <SiteShell locale="en"> (mismo ThemeRoot classic; data-page="home" en /en/)
    not-found.tsx               ← <NotFoundView locale="en">
    [...missing]/page.tsx       ← force-dynamic; notFound()
    page.tsx · projects/ · projects/[slug]/ · services/ · about/ · blog/ · blog/[slug]/ · now/ · contact/
```

- Páginas EN = adaptadores de ~10 líneas sobre `components/views/*` con `locale="en"`; las de catálogo
  con `generateStaticParams` + `dynamicParams = false` (proyectos: mismos slugs; posts: slugs EN).
- Build: todo el árbol EN es ○/● salvo `ƒ /en/[...missing]` (intencionado, §9.3).
- Publicación: `publishedLocales` vive en `content/publication.ts` (reexportado por `routes.ts`) para
  poder simularla en tests (`vi.doMock`). Mientras no incluya `"en"`, cada página EN lleva
  `noindex, follow`, canonical y `og:url` propios, y **ni ES ni EN emiten hreflang ni
  `og:locale:alternate`** (`buildMetadata` solo los pone si el idioma de la página está publicado).
- Escritorio: `/en/?view=retro` abre el escritorio en inglés. Todo su microcopy sale de `ui.os`
  (resuelto en `HomeView` y pasado por props; `LocaleProvider` da el idioma para los datos `L`
  de proyectos, perfil y servicios). `format()` se movió a `content/format.ts` (sin dependencias) para
  usarlo en cliente. Único cambio visible en ES: el lateral del asistente de servicios pasa de
  "Project Setup Wizard" a "Asistente de configuración de proyecto" (texto de `ui.os.wizard.sidebar`).
- Tests: `tests/unit/route-files.test.ts` (paridad de `page.tsx` ES/EN para toda `RouteKey` sin `since`
  o con `since ≤ 3`, y que cada página EN use una vista con `locale="en"`); `app-structure` (raíz, 404 y
  catch-all EN); `metadata` (EN hoy con noindex y sin hreflang; con EN publicado, hreflang recíproco);
  `i18n-boundaries` amplía la regla de "sin literales" al escritorio y al resto de componentes cliente.
- Smoke: rastrea el árbol EN desde `/en/` (22 páginas: 200, `lang="en"`, canonical y `og:url` propios,
  noindex y sin hreflang mientras EN no esté publicado) y comprueba `/en/no-existe/`,
  `/en/projects/no-existe/` y `/en/blog/no-existe/` → 404 + noindex + sin canonical. Con navegador
  (Edge headless): el 404 EN hidrata con `lang="en"` y su UI; el escritorio EN no tiene microcopy ES.
- Contenido pendiente (no es código): `technologies` de Civicoin incluye "Diseño editorial" (no es `L`);
  nombres propios en ES (Servicios Nutresa, Tecnológico de Antioquia) se mantienen a propósito.

### 11.2 P7: selector de idioma y enlaces internos

- `lib/i18n/pages.ts`: inventario único (`availablePages()`: 7 estáticas + casos de estudio + posts,
  con su ruta en cada idioma). Dos vistas (§8.6): `languageIndex(locale)` (equivalencias, incluye
  `noindex`) y `publicPages()` (indexables e idiomas publicados, para P8).
- `components/shell/language-switch.tsx` (cliente, `prefetch={false}`, `hreflang` y `lang` del
  destino): `SiteShell` calcula `languageIndex(locale)` en el servidor y la cabecera lo muestra como
  un enlace más de la navegación ("English version" / "Versión en español"). Sin equivalente (404) →
  portada del otro idioma. Visible ya, antes de P9, porque es la vía de revisión del EN. Cambio
  visible intencionado en ES: ese enlace en la cabecera de las 23 páginas medidas (el resto del texto
  ES no cambia). Hereda `.main-nav a` y añade borde fino (`.main-nav .language-switch`). Busca la
  equivalente por `canonicalPath` (`/proyectos/%63ia-sur/` resuelve) y, en el cliente, conserva
  `?servicio=` en contacto y el `#fragmento` (`carryOver`); el HTML del servidor enlaza a la ruta sola
  (sin `useSearchParams`, así que sin Suspense).
- `lib/i18n/links.ts` → `localizeInternalHref(esHref, locale)`: traduce las rutas ES del cuerpo de
  los posts (con ancla y query), deja igual externos, `/cv/`, `/api/` y rutas desconocidas, y lanza en
  build si una ruta ES conocida no tiene equivalente. Lo usa `PostBody`; los proyectos no tienen
  enlaces internos en su contenido. El escritorio ya enlaza por idioma (P6).
- Tests: `tests/unit/i18n-links.test.ts` (inventario, reciprocidad de equivalencias, traducción de
  enlaces y que todos los enlaces del cuerpo EN de los posts queden bajo `/en/`). Smoke: en cada
  página EN ningún `<a href>` interno sale de `/en/` salvo `/cv/`, `/api/` y el selector
  (`hreflang="es"`), y todas tienen selector. Edge headless: selector en `/proyectos/cia-sur/`,
  `/en/blog/how-seo-helps-your-business-grow/` y `/sobre-mi/` → equivalente exacta y `lang` correcto
  tras la recarga.

### 11.3 P8: sitemap y hreflang

- `app/sitemap.ts` sale de `publicPages()`: una entrada por página indexable e idioma publicado;
  `alternates.languages` (con `x-default` = ES) solo cuando la página está publicada en más de un
  idioma; `lastModified` solo en blog y posts. Hoy (solo ES) el XML servido es **byte a byte igual**
  al anterior (mismo orden: estáticas, posts, proyectos) y no lleva alternates.
- Hreflang del `<head>` gobernado por la misma regla (`buildMetadata`, P6): sin hreflang mientras
  EN no esté publicado, recíproco cuando lo esté.
- Tests (`tests/unit/sitemap.test.ts`): hoy = URLs ES de la línea base sin alternates; con
  `publishedLocales = ["es","en"]` simulado (`vi.doMock("@/content/publication")`): doble de
  entradas, grupo `{es, en, x-default}` en cada una, recíproco, x-default = ES y sin `/os`/`/classic`.
- Smoke: cada `<loc>` → 200 sin noindex, `lang` según prefijo; sin EN publicado, ni hreflang en
  `<head>` ni alternates en el sitemap; con EN publicado, `<head>` = sitemap, incluye la propia URL,
  x-default = ES y recíproco.
- Ensayo de P9 (build temporal con `["es","en"]`, revertido sin commit): `npm run smoke` en verde con
  44 URLs en el sitemap, hreflang recíproco en `<head>` y sitemap, EN sin noindex y
  `og:locale:alternate` cruzado.

### 11.4 Qué verificar en P9 (publicar EN) — hecho, ver §11.6

1. Revisión del usuario del texto EN: las 22 páginas EN (cabecera → "English version") y el escritorio
   en `/en/?view=retro`. Pendiente de contenido: `technologies` de Civicoin ("Diseño editorial").
2. Cambiar solo `content/publication.ts` → `["es", "en"]`.
3. Línea base: regenerar `tests/fixtures/routes-baseline.json` y documentar en §10 los cambios
   esperados: ninguno en status/title/canonical de las URLs ES; el snapshot no mide hreflang, pero el
   sitemap pasa de 22 a 44 URLs.
4. `npm run check`, build standalone y `npm run smoke` (ya cubre el caso publicado; ensayado en P8).
5. Ajustar el texto del test "hoy (solo ES publicado)" de `sitemap.test.ts` y el de `metadata.test.ts`
   (EN con noindex), que fallarán a propósito al publicar.
6. Revisar con Search Console tras desplegar (Fase 7) y la prueba Traefik + Cloudflare de §8.3
   (HTML/RSC de `/en/*` con `Vary` y `Cache-Control` correctos).

### 11.5 Lote de correcciones Codex/QA sobre P8

- Validador único de segmentos (`isValidSegment`) en `href`/`matchPath`; `canonicalPath` es la clave de
  `languageIndex`, `localizeInternalHref` y el selector. `%2F`, `.` y `..` no son rutas del sitio.
- `seoEligibility` (content/routes.ts): criterio común de `buildMetadata` y del sitemap
  (`RouteDef.indexable`, `index`, idioma publicado y `canonicalTo`).
- Smoke: selector con `href`/`hreflang`/`lang` en ambos sentidos (portada, proyecto, post de slug
  traducido) con navegación al destino y vuelta, y selector del 404 ES. El 404 EN es el error shell
  (§9.1): la navegación real desde `/en/no-existe/` y el caso `/contacto/?servicio=shopify` → EN con
  Shopify preseleccionado se comprueban en Edge headless.
- Contacto: `content/contact-errors.ts` es el listado único de códigos; `message` conserva el texto
  ES exacto de cada rama previa a P4.

### 11.6 P9: inglés publicado (hecho)

- `content/publication.ts` → `["es", "en"]`. Es el único cambio de producción; el resto son tests,
  smoke y línea base.
- Resultado en el standalone:
  - Sitemap con 44 URLs (22 ES + 22 EN), cada una con alternates recíprocos `es`/`en` y
    `x-default` = ES.
  - Las páginas `/en/…` son indexables (sin `noindex`), con canonical propio, hreflang recíproco en
    `<head>` (igual al del sitemap) y `og:locale:alternate`.
  - Las páginas ES no cambian, salvo que ahora anuncian el EN: hreflang y `og:locale:alternate = en_US`.
  - `/os/`, `/classic/`, `/en/os/` y `/en/classic/` siguen sin existir (404 con `noindex`). El 404 EN
    sigue siendo 404 con `noindex`.
- Línea base (§10): solo entran las 22 URLs EN; las ES y las redirecciones no cambian en ningún campo.
- Tests: los casos "hoy" pasan a afirmar el estado publicado. El estado anterior (solo ES) se
  conserva como caso simulado con `vi.doMock("@/content/publication")` en `metadata.test.ts` y
  `sitemap.test.ts`.
- Smoke: además de lo anterior, comprueba `og:locale:alternate` en cada URL del sitemap y que la
  mitad de las URLs sean EN.
- **Pendiente al desplegar (Fase 7):**
  - Prueba HTML/RSC de `/en/*` y de las ES a través de Traefik + Cloudflare (§8.3, riesgo 3 de §9),
    con purga de la caché de Cloudflare: status, `Content-Type`, idioma, `Cache-Control` y `Vary`,
    sin intercambio HTML/RSC.
  - Enviar el sitemap y revisar en Search Console.


## 12. Rutas del SO (O3, Fase 4)

Primera entrega de `/os/` (docs/arquitectura-os.md §1): rutas, catálogo y metadata, sin shell cliente todavía.

- **Rutas nuevas** (`since: 4`, `indexable: false`, ya reservadas en `content/routes.ts`): `/os/`,
  `/os/proyectos/<slug>/`, `/en/os/`, `/en/os/projects/<slug>/`. Árbol: `app/(es)/os/` y `app/en/os/`,
  **hermanos de `(site)`** (layout propio por idioma, sin `template.tsx`; el `page-transition` queda en
  `(site)`). Cuelgan del layout raíz de su idioma, como las páginas públicas.
- **Catálogo único** `osProjectSlugs` (`content/projects.ts`; por defecto los 13 casos con portada, Q6). Lo
  consumen `osProjectParams()` (`generateStaticParams`), `refs()` de `lib/i18n/pages.ts` (selector de
  idioma), y las vistas (listado y detalle). `dynamicParams = false` en ambos slugs. `os` está en
  `staticKeys`. `publicPages()` las excluye por `indexable`: fuera del sitemap y de `llms.txt`.
- **Metadata** (`components/views/os.tsx`): `osMetadata` y `osProjectMetadata` usan `buildMetadata`, que por
  `seoEligibility` da `robots: noindex, follow`, canonical y `og:url` propios, sin hreflang ni
  `og:locale:alternate`. Los layouts `os/` repiten el `noindex` como red. `robots.ts` no cambia (sin
  `Disallow: /os/`, para que el `noindex` se pueda leer).
- **404 bajo `/os/`**: ES, `global-not-found` (HTML completo, `lang="es"`, `noindex`, sin canonical).
  EN, el "error shell" de Next (404 + `noindex`, sin canonical; §9.1): los `/en/os/…` no pasan por el
  `not-found.tsx` de `(site)`. Un slug excluido (p. ej. `vaulto`, sin portada) responde igual.
- **Tests**: `route-files.test.ts` con `CURRENT_PHASE = 4` y raíz por familia (`os*` bajo `app/(es)` y
  `app/en`, no bajo `(site)`); `app-structure.test.ts` (layout propio, sin `template.tsx`, parámetros del
  catálogo); `route-os.test.ts` (catálogo = casos públicos, mismo conjunto en SSG, selector y detalle, slug
  excluido sin metadata ni enlace, metadata, fuera de `publicPages`); `i18n-links.test.ts` cuenta `os` y
  sus proyectos en `availablePages()`.
- **Smoke**: `/os/`, `/en/os/` y un proyecto en cada idioma (200, `lang`, `noindex, follow`, canonical y
  `og:url` propios, sin hreflang, fuera del sitemap, `os-root` y `<noscript>` en el HTML inicial, enlaces
  reales a los proyectos) y 404 con `noindex` para slugs fuera del catálogo y rutas inexistentes.
- **Línea base** (`tests/fixtures/routes-baseline.json`): sin cambios. El SO no entra al sitemap ni a las
  redirecciones; el sitemap sigue en 44 URLs.
- **Microcopy**: sección nueva `ui.osShell` (no `ui.os`) para no engordar el HTML de `/` mientras el overlay
  siga vivo; en O9 se retira `os` y `osShell` pasa a llamarse `os`.

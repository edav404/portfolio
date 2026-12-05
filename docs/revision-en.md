# Revisión de calidad del inglés (Paso 3, Fases 6 a 8)

Fecha: 2026-12-05. Rama `fase/6-lanzamiento`. Este documento solo propone cambios: no se ha tocado ningún `content/*.ts`. Los cambios se aplican únicamente cuando el autor los apruebe.

Fuentes revisadas: `content/profile.ts`, `experience.ts`, `projects.ts`, `project-labels.ts`, `services.ts` (incluye testimonios), `stats.ts`, `pages.ts`, `ui.ts`, `posts.ts` (2 posts), `site.ts`, `routes.ts` (slugs y títulos), `people.ts`, `contact-errors.ts` y los textos EN de `lib/metadata.ts` (alt de la imagen OG). No hay más textos EN fuera de `content/` y `lib/metadata.ts` (se comprobó con búsqueda en `app/`, `lib/` y `components/`).

## Resumen

- Cadenas EN revisadas: unas 900 (≈ 850 claves `en:` más los elementos de listas y los bloques de los posts). Un 20 % es microcopy técnico de EDAV OS (ventanas, atajos, anuncios para lectores de pantalla).
- Valoración general: el inglés es bueno. Está redactado en primera persona, con verbos de impacto en la experiencia (`Built`, `Redesigned`, `Rebuilt`, `Consolidated`) y casi sin calcos. Los cambios son pulido, no reescritura.
- Cambios propuestos: **72 filas** (la fila 60 agrupa 5 cadenas idénticas).

| Severidad | Filas | Significado |
|---|---|---|
| Error | 3 | Significado distinto del ES, nombre inconsistente o salida mal formada |
| Poco natural | 29 | Calco del español, frase torpe o término poco habitual para un reclutador |
| Estilo | 40 | Coherencia, americanismos, puntuación, mayúsculas, pulido |

### Decisiones de estilo globales (las que propongo aplicar)

1. **Mayúsculas: sentence case** para titulares, botones, etiquetas y títulos SEO. Es lo que domina en todo el sitio (`Websites and stores for real brands.`, `Get in touch`, `Request a proposal`). Excepciones deliberadas, que se dejan como están: el cargo (`Full-Stack & Automation Developer`), los nombres propios y de proyectos, y los nombres de aplicaciones y ventanas de EDAV OS en estilo Windows (`My Work`, `New Message`, `Command Prompt`).
2. **Full-Stack con guion siempre.** Hoy conviven `Full-Stack`, `full-stack` y `Full Stack` (filas 5, 71 y 72). Criterio: `Full-Stack` en mayúscula cuando es el cargo, `full-stack` en minúscula dentro de una frase, y nunca `Full Stack` sin guion.
3. **`&` solo en etiquetas cortas y cargos; `and` en frases.** Hoy se cumple casi siempre (`CMS & e-commerce`, `Process discovery`, `Web development and e-commerce projects`). No hay que cambiar nada.
4. **Americano, no británico.** Lo dominante es americano (`optimize`, `catalog`, `color`, `localized`, `center`). Las excepciones son `cancelled` (fila 61) y `handover` (fila 42).
5. **Sin coma de Oxford.** Todo el sitio escribe `A, B and C`. Las dos excepciones son la lista de países (fila 46) y `tourBody` (fila 62).
6. **Contracciones.** El microcopy usa contracciones (`couldn't`, `isn't`, `You've`). Se unifican las pocas frases sin ellas (fila 70).
7. **Nombre del país.** `Colombia`, `Mexico` y `United States` sin tilde en inglés. `US` solo como adjetivo o en etiquetas cortas.
8. **Puntuación tipográfica.** Apóstrofo recto `'` en todo el sitio, salvo en una cadena (fila 66). Puntos suspensivos: mezcla de `…` y `...` (ver "Para decidir").
9. **Términos fijos.**
   - `case study` (nunca `project page`).
   - `Get in touch` para "Escríbeme" en todas partes.
   - `Digital Accelerator` para el puesto en Servicios Nutresa.
   - `ED assistant` para el asistente.
   - `Retro screen effect` para el efecto CRT.

## Portada, perfil y "Sobre mí" (`profile.ts`, `pages.home`)

| # | Clave | Actual | Propuesto | Motivo | Sev. |
|---|---|---|---|---|---|
| 1 | `profile.about.title.en` | Developer, automator and lifelong learner. | Developer, automation builder and lifelong learner. | `automator` no es un sustantivo habitual para un cargo. Lo normal en un perfil técnico es `automation builder`, `automation developer` o similar. | Poco natural |
| 2 | `profile.bio.en[0]` | I'm Emmanuel Dávila. I'm completing the final semester of the Tecnología en Sistemas (Systems Technology) program at Tecnológico de Antioquia, where I also completed the Técnico Profesional en Sistemas program. I live in the Medellín metropolitan area, Colombia. | I'm Emmanuel Dávila, a Systems technician (Técnico Profesional en Sistemas) and a final-semester student in the Tecnología en Sistemas (Systems Technology) program at Tecnológico de Antioquia. I live in the Medellín metropolitan area, Colombia. | Dos frases seguidas con `I'm` y la repetición de `program`. La versión propuesta sigue el orden del ES, que además dice `sexto y último semestre`. | Poco natural |
| 3 | `profile.bio.en[2]` | …document the work and leave teams able to work independently. | …document the work and leave teams self-sufficient. | Más corto y más natural; mantiene el sentido de `con autonomía`. | Estilo |
| 4 | `profile.bio.en[3]` | I'm self-taught at heart and like to propose improvements beyond what I'm assigned: at Servicios Nutresa, my proposal to use AI agents turned into a request from the Automation team. | I'm self-taught and like to propose improvements beyond my assigned tasks: at Servicios Nutresa, my proposal to use AI agents led to a request from the Automation team. | `at heart` no está en el ES (`Aprendo de forma autodidacta`). `turned into a request` choca con `led to a request` de `experience.ts`. | Poco natural |
| 5 | `profile.shortHeadline.en` | Full Stack · Automation | Full-Stack · Automation | Guion, como en `headline` (decisión 2). | Estilo |
| 6 | `pages.home.hero.lead.en` | Developer in Medellín, in my final semester of Systems Technology. I build custom websites and products, and I'd rather understand the process before opening the editor. | I'm a developer in Medellín finishing my final semester of Systems Technology. I build custom websites and products, and I'd rather understand the process before opening the editor. | El ES es una frase nominal que funciona en español; en inglés el fragmento `Developer in Medellín, in my final semester…` suena a telegrama justo bajo `Hi, I'm Emmanuel.` | Estilo |
| 7 | `pages.home.hero.desktopNote.en` | Like to explore? This portfolio also exists as a desktop with windows, a terminal and music: EDAV OS. Same content. | Want to play around? This portfolio also comes as a windowed desktop with a terminal and music: EDAV OS. Same content. | El ES dice `¿Te gusta jugar?`; `explore` cambia el sentido. `exists as` es calco de `existe como`. | Poco natural |
| 8 | `pages.home.ownWork.title.en` | What I build on my own, with others. | What I build on my own initiative, with others. | `on my own, with others` es una contradicción evidente en inglés. El ES tiene el mismo juego, pero allí se entiende como `por mi cuenta`. | Poco natural |
| 9 | `pages.home.experience.title.en` | I learned by building, including from inside a company. | I learned by building, including from the inside of a company. | Más fluida (`from the inside`). Alternativa sin cambio: dejar tal cual. | Estilo |
| 10 | `pages.home.services.copy.en` | I also take freelance projects: websites, stores and process automation. I understand the process before building and document everything. | I also take on freelance projects: websites, stores and process automation. I understand the process before building and document everything. | `take on` es el phrasal verb habitual para aceptar encargos. | Estilo |
| 11 | `pages.home.finalCta.copy.en` | If you have a role, a project or just an idea, write to me. My CV and direct channels are here too. | If you have an open role, a project or just an idea, get in touch. My CV and direct channels are here too. | `a role` es ambiguo (podría ser un papel). `open role` es lo que dice un reclutador. `write to me` es calco; el botón ya dice `Get in touch`. | Poco natural |
| 12 | `ui.common.writeMe.en` | Write to me | Get in touch | `Escríbeme` se traduce `Get in touch` en 5 sitios (nav, hero, OS, 404, CTA). Esta es la única variante. | Poco natural |

## Proyectos (`projects.ts`)

Orden de impacto: primero los destacados (Vaulto, Encorely, Green Holds Shopify, BioGenesis, Green Holds México).

| # | Clave | Actual | Propuesto | Motivo | Sev. |
|---|---|---|---|---|---|
| 13 | `vaulto.summary.en` | …in one view that answers “with what I have and what's pending, will I make it?”. | …in one view that answers one question: “given what I have and what's still due, will I make it?” | Cierre `?”.` con puntuación doble. `llego o no llego` es una expresión (llegar a fin de mes): el EN actual pierde el contexto de que es una pregunta sobre el dinero. Ver "Para decidir" (D3). | Poco natural |
| 14 | `vaulto.solution.en` | …PowerSync synchronization over Supabase, mandatory RLS policies and two-way debts (I owe / owed to me). | …PowerSync sync on top of Supabase, mandatory row-level security (RLS) policies and two-way debts (what I owe / what I'm owed). | `RLS` sin desarrollar no lo conoce todo reclutador. `owed to me` queda cojo junto a `I owe`. | Poco natural |
| 15 | `encorely.summary.en` | …see who else is going with similar music taste. | …see who else is going and shares your taste in music. | `going with similar music taste` se puede leer como `viajando con`. | Estilo |
| 16 | `encorely.solution.en` | A musical DNA built from ratings, a “who else is going” radar, mutual matches only when sharing a concert, and end-to-end encrypted chat. | A music DNA built from your ratings, a “who else is going” radar, mutual matches only when both people are going to the same concert, and end-to-end encrypted chat. | `when sharing a concert` es un modificador colgante (calco de `con un concierto en común`). | Poco natural |
| 17 | `motila.summary.en` | …bookings, calendar, team, loyalty, service tracking and payouts. | …bookings, calendar, team, customer loyalty, completed services and payouts. | `service tracking` no corresponde a `servicios realizados` (son los servicios ya hechos). `loyalty` solo es ambiguo. | Estilo |
| 18 | `motila.solution.en` | Dashboards for owner, barber and platform, plus account-free public booking. I contribute features and support its Facebook and TikTok presence. | Dashboards for owners, barbers and the platform, plus public booking without an account. I contribute features and support its Facebook and TikTok presence. | Plurales y artículos naturales. `account-free` no es habitual. | Estilo |
| 19 | `bot-recordatorios-ia.summary.en` | A Telegram bot I send voice notes or text to; AI transcribes and summarizes them, stores them as reminders and notifies me daily or on request. | A Telegram bot where I send voice notes or text; it transcribes and summarizes them with AI, saves them as reminders and notifies me daily or on request. | El sujeto de `stores` y `notifies` queda en `AI`, que no guarda ni avisa; es el bot (o el flujo). | Poco natural |
| 20 | `bot-recordatorios-ia.solution.en` | …and schedules daily and on-demand notifications. | …and schedules daily alerts and on-demand lookups. | El ES dice `avisos diarios y consultas a demanda`: lo que se pide a demanda son consultas, no avisos. El EN cambia el sentido. | Error |
| 21 | `green-holds-shopify.solution.en` | Built a suite of isolated Liquid sections with BEM and schemas editable from the Shopify customizer. | Built a suite of Liquid sections, scoped with BEM naming, with schemas editable from the Shopify theme editor. | Shopify llama `theme editor` a la herramienta (el ES `personalizador` es su nombre localizado). `isolated with BEM` es impreciso: BEM aísla por nomenclatura. | Poco natural |
| 22 | `civicoin.summary.en` | Identity for a proposal connecting blockchain technology and sustainable mobility on the Medellín Metro. | Brand identity for a proposal connecting blockchain technology and sustainable mobility on the Medellín Metro. | `Identity` suelto es ambiguo (la categoría dice `Visual identity`). | Estilo |
| 23 | `green-holds-mexico.title` (cadena fija, no `L`) | Green Holds México | `{ es: "Green Holds México", en: "Green Holds Mexico" }` | El `alt` EN, el slug y el resto del EN usan `Mexico`. En las páginas EN el título muestra `México`. Requiere pasar el título a `L` (el tipo ya lo admite). | Error |
| 24 | `the-brant.challenge.en` | Project an international vision through a clean, modern and professional website. | Project an international vision through a restrained, modern and trustworthy website. | El ES dice `sobria, moderna y confiable`; `professional` no equivale a `confiable` ni a `sobria`. | Poco natural |
| 25 | `anomaly-studio.solution.en` | Organized the offer around client needs… | Organized the services around client needs… | `offer` como sustantivo es calco de `propuesta/oferta`. | Estilo |
| 26 | `zona-work.summary.en` | …to better reflect its spaces, services and offer for professionals and companies. | …to better reflect its spaces, services and value proposition for professionals and companies. | Mismo calco. `propuesta` aquí es `value proposition`. | Estilo |
| 27 | `big-vapers-company.solution.en` | Developed a manageable, responsive WooCommerce structure aligned with the brand's business goals. | Developed a responsive, easy-to-manage WooCommerce store aligned with the brand's business goals. | `manageable structure` suena a calco de `estructura administrable`. | Estilo |
| 28 | `tech-byte.alt.en` | Tech Byte Co tech e-commerce | Tech Byte Co online tech store | `tech e-commerce` no es una frase de alt natural para lectores de pantalla. | Poco natural |

## Experiencia y formación (`experience.ts`)

| # | Clave | Actual | Propuesto | Motivo | Sev. |
|---|---|---|---|---|---|
| 29 | `servicios-nutresa.summary.en` | …I worked with IT (automation), Analytics & Data and process owners across other departments. | …I worked with IT (automation), Analytics & Data teams and process owners in other departments. | Falta el sustantivo (`teams`); `across other departments` es redundante tras `Based in the Tax department`. | Poco natural |
| 30 | `servicios-nutresa.highlights.en[2]` | …applying Hick's law… | …applying Hick's Law… | Es el nombre de una ley: `Hick's Law`. | Estilo |
| 31 | `servicios-nutresa.highlights.en[3]` | …Excel export, without Premium licenses. | …Excel export, without requiring Premium licenses. | `without Premium licenses` suena a que no había licencias. Además `AIU` solo lo conoce un lector colombiano (ver D4). | Estilo |
| 32 | `servicios-nutresa.highlights.en[4]` | Supported other departments with Canvas apps replacing legacy Apps Script and AppSheet solutions. | Supported other departments with Canvas apps that replaced legacy Apps Script and AppSheet solutions. | El participio `replacing` es ambiguo; el resto de la lista está en pasado. | Estilo |
| 33 | `servicios-nutresa.highlights.en[5]` | Set up a role-based development environment with separate stages, and led weekly guided build sessions to help users work more independently. | Set up a role-based development environment with separate environments for each stage, and led weekly guided build sessions so users could work independently. | `separate stages` es ambiguo; el ES dice `separación de ambientes`. No se añade ningún dato nuevo. | Poco natural |
| 34 | `servicios-nutresa.highlights.en[8]` | IT automation leadership recognized my initiative and ability to learn independently. | Recognized by IT automation leadership for my initiative and self-directed learning. | Más directa y en la misma forma verbal que el resto de logros; el original suena a frase decorativa. | Estilo |
| 35 | `freelance.location.en` | Remote · Colombia, Mexico & USA | Remote · Colombia, Mexico & US | `USA` frente a `United States` en el resto del sitio (decisión 7). `US` cabe en una etiqueta corta. | Estilo |
| 36 | `freelance.highlights.en[1]` | Editable Shopify Liquid sections so client teams keep control without breaking the theme. | Built editable Shopify Liquid sections so client teams keep control without breaking the theme. | Es el único elemento de la lista que no empieza por verbo; impacto antes que tareas. | Estilo |
| 37 | `nora-data.summary.en` | Managed the brand's WordPress site, SEO and content improvements, customer service on digital channels and domestic shipping logistics. | Managed the brand's WordPress site (SEO and content improvements), handled customer service on digital channels and coordinated domestic shipping. | Lista de 4 sustantivos tras `Managed`: parece que gestionó el servicio al cliente como sitio web. | Poco natural |
| 38 | `davila-trujillo.summary.en` | Calendar management, support preparing legal documents and client communication. | Calendar management, support with preparing legal documents and client communication. | `support preparing` pide preposición. | Estilo |
| 39 | `education.tdea-tecnico.detail.en` | Completed in 2026 | Graduated in 2026 | El ES dice `Graduado en 2026`. | Estilo |

## Servicios y testimonios (`services.ts`)

| # | Clave | Actual | Propuesto | Motivo | Sev. |
|---|---|---|---|---|---|
| 40 | `shopify.kicker.en` | Flexible e-commerce with its own identity. | Flexible e-commerce with a distinct brand identity. | `its own` no tiene referente claro (¿Shopify o la tienda?). | Poco natural |
| 41 | `shopify.includes.en[3]` | Responsive | Responsive design | Elemento de lista suelto; en WordPress ya dice `Responsive design`. | Estilo |
| 42 | `automatizacion.includes.en[4]` | Documentation & handover | Documentation & handoff | `handover` es británico; en EE. UU. se dice `handoff`. | Estilo |
| 43 | `diseno-web.description.en` | …from brief and wireframes to a visual system ready for development. | …from the brief and wireframes to a visual system ready for development. | Falta el artículo. | Estilo |
| 44 | `testimonials[Pinceladas].quote.en` | We worked with Emmanuel to build our website and were very happy with the result. | We worked with Emmanuel to build our website and were happy with the result. | El ES dice `satisfechos`; `very` añade un énfasis que el cliente no escribió. Es una cita traducida. | Estilo |
| 45 | `testimonials[Green Holds].quote.en` | …our website with SEO, and he also helped with email marketing to grow customers and sales. | …our website with SEO positioning, and he also helped with email marketing to grow our customer base and sales. | `with SEO` pierde `posicionamiento`; `grow customers` no se dice. | Poco natural |

## Cifras (`stats.ts`)

| # | Clave | Actual | Propuesto | Motivo | Sev. |
|---|---|---|---|---|---|
| 46 | `stats[countries].label.en` | Countries: Colombia, Mexico, and United States | Countries: Colombia, Mexico and the United States | `Intl.ListFormat("en")` mete coma de Oxford (comprobado en Node) y rompe la regla del resto del sitio (`Colombia, Mexico and the United States` en `pages.home.clientWork.copy`). Hay dos arreglos de código posibles: usar `en-GB` solo en `ListFormat`, o componer la lista a mano. Falta además el artículo `the`. | Error |

## Páginas: proyectos, servicios, contacto y Ahora (`pages.ts`)

| # | Clave | Actual | Propuesto | Motivo | Sev. |
|---|---|---|---|---|---|
| 47 | `pages.projects.catalog.copy.en` | Each case study sums up the challenge… | Each case study summarizes the challenge… | Registro; `sums up` es coloquial para un catálogo. | Estilo |
| 48 | `pages.services.process.steps.direction.title.en` | Direction | Design direction | `Direction` solo no dice nada en inglés (arquitectura, wireframes, sistema visual). | Estilo |
| 49 | `pages.contact.brief.points.en[0]` | A clear, no-commitment reply. | A clear, no-obligation reply. | `no-obligation` es la colocación habitual. | Poco natural |
| 50 | `pages.now.hero.lead.en` | A living page with my recent music activity on Last.fm and a few things on my mind right now. | A live page with my recent music activity on Last.fm and a few things I'm curious about right now. | `living page` es calco de `página viva`; el ES dice `ocupan mi curiosidad`, no `on my mind`. | Poco natural |
| 51 | `pages.now.focus.items.en[0]` | Building web experiences with their own identity. | Web experiences with a distinct identity. | `their own identity` es ambiguo; el resto de elementos son frases nominales, este es el único gerundio. | Poco natural |
| 52 | `pages.now.finalCta.title.en` | Do you also create better with music? | Do you create better with music, too? | `also` en medio de la frase suena a calco de `también`. | Estilo |

## Blog (`posts.ts`)

| # | Clave | Actual | Propuesto | Motivo | Sev. |
|---|---|---|---|---|---|
| 53 | `posts[0].seoTitle.en` | Why your business needs a website and how to choose | Website for your business: benefits and how to choose | Le falta el objeto a `how to choose` (¿qué?). La propuesta tiene 53 caracteres y mantiene el límite de 53 de `seoTitle`; refleja el ES. | Poco natural |
| 54 | `posts[0].body.en[0]` | …all of those channels are rented ground… | …all of those channels are rented land… | `building on rented land` es la expresión inglesa para `terreno prestado`. | Poco natural |
| 55 | `posts[0].body.en` (ul 1, ítem 1) | I explain how in [how SEO can help your business](…). | I cover this in [how SEO can help your business](…). | `explain how in how…` repite `how`. | Estilo |
| 56 | `posts[0].body.en` (ul 2, ítem 6) | …the team edits each section from the Shopify customizer. | …the team edits each section from the Shopify theme editor. | Mismo término que la fila 21. | Poco natural |

## Interfaz y microcopy (`ui.ts`)

| # | Clave | Actual | Propuesto | Motivo | Sev. |
|---|---|---|---|---|---|
| 57 | `ui.post.nextTitle.en` | Shall we talk about your project? | Want to talk about your project? | `Shall we` es británico y formal para un CTA. | Poco natural |
| 58 | `ui.contactForm.errors.server.en` | The message couldn't be sent. Please try WhatsApp. | The message couldn't be sent. Please message me on WhatsApp instead. | `try WhatsApp` suena a error de sistema; las otras tres variantes dicen `message me on WhatsApp`. | Poco natural |
| 59 | `ui.contactForm.errors.rate_limited.en` | The sending limit has been reached. Try again later or message me on WhatsApp. | You've reached the sending limit. Try again later or message me on WhatsApp. | Voz activa, igual que `rateLimitedWait` (`You've sent several messages…`). | Estilo |
| 60 | `ui.os.taskbar.screenEffect`, `contextMenu.screenEffect`, `settings.screenEffect`, `announce.effectOn`, `announce.effectOff` (`.en`) | Old screen effect (on / off) | Retro screen effect (on / off) | `Old screen effect` es calco de `pantalla antigua`; el efecto es CRT/retro. | Poco natural |
| 61 | `ui.os.announce.moveCancel.en` | Move cancelled | Move canceled | Americano (decisión 4). | Estilo |
| 62 | `ui.os.boot.tourBody.en` | Explore the projects, pick an assistant, or open a terminal. | Explore the projects, pick an assistant or open a terminal. | Sin coma de Oxford (decisión 5). | Estilo |
| 63 | `ui.os.boot.enter.en` | Enter desktop | Enter the desktop | Falta el artículo. | Estilo |
| 64 | `ui.os.boot.skipHint.en` | Any click or key skips the startup | Click or press any key to skip startup | Forma imperativa habitual en pantallas de arranque. | Estilo |
| 65 | `ui.os.clippy.appearing.en` | Starting ED Assistant... | Starting ED assistant… | Mayúsculas inconsistentes (el resto del sitio dice `ED assistant`) y puntos suspensivos. | Estilo |
| 66 | `ui.os.easterEgg.velkommenNote.en` | Stan LePard’s original 1996 mix. | Stan LePard's original 1996 mix. | Único apóstrofo curvo del EN (el resto es recto). | Estilo |
| 67 | `ui.os.settings.screensaverHelp.en` | It starts by itself when the mouse and keyboard are idle, on the desktop and not on phones. Any key, click or movement closes it. | It starts on its own when the mouse and keyboard are idle (desktop only, not on phones). Any key, click or movement closes it. | Frase más ligera. | Estilo |
| 68 | `ui.os.fallback.lead.en` | …Meanwhile you can browse the projects as regular pages. | …In the meantime you can browse the projects as regular pages. | `Meanwhile` sin `in the` es poco natural al inicio. | Estilo |
| 69 | `ui.os.errors.unsavedSending.en` | Your message is being sent: if you close now, it may still be delivered, because closing does not undo it. | Your message is being sent. If you close now, it may still go through, because closing doesn't cancel it. | Dos puntos mal usados, `undo` y falta de contracción (decisión 6). | Poco natural |
| 70 | `ui.os.announce.assistantCollapsed.en` (y `errors.unsavedBody.en`) | …so it does not cover the focused element / …you will lose what you wrote. | …so it doesn't cover the focused element / …you'll lose what you wrote. | Contracciones, como el resto (decisión 6). | Estilo |
| 71 | `ui.nav.brandTagline.en` | Full Stack · automation | Full-Stack · Automation | Guion y mayúscula, como `profile.headline`. | Estilo |
| 72 | `ui.os.start.tagline.en` | Full Stack & automation | Full-Stack & Automation | Mismo criterio. | Estilo |

## Para decidir el autor

| # | Caso | Opción A | Opción B | Recomendación |
|---|---|---|---|---|
| D1 | `CV` o `résumé`. Se usa `CV` en botones, `cvEs/cvEn` y archivos (`emmanuel-davila-cv-en.pdf`). | Mantener `CV` (es lo normal en Colombia y la UE, y para el sector tech internacional se entiende). | `Résumé` en el EN (lo que esperan los reclutadores de EE. UU.). Exige renombrar archivos y rutas. | A salvo que el público objetivo sea EE. UU. |
| D2 | Registro del hero: `automate the repetitive stuff` (hero, tagline) y `repetitive work` (OS). | Dejar el tono cercano (`stuff`). | `automate repetitive work`: más profesional. | A, es coherente con el tono de la marca; solo unifica si cambias uno. |
| D3 | Vaulto: la pregunta. | `“given what I have and what's still due, will I make it?”` (fila 13) | `“…will I make it to the end of the month?”` Aclara el idioma, pero añade `end of the month`, que el ES solo implica. | A, sin añadir. Confirma si `llego` significa fin de mes. |
| D4 | `AIU` en el logro de Power Apps (fila 31). | Dejar `AIU and VAT` (el ES también). | Glosar: `AIU (administration, contingencies and profit) and VAT`. | B si el CV EN se envía fuera de Colombia. Es un dato que ya está en el ES, solo expandido. Confirma la expansión. |
| D5 | Sello `Own product` / `Own project` (`client.en` de Vaulto y Encorely, `ownershipLabels.own`, filtro `Own`). En ES siempre `Proyecto propio`. `Own project` es poco natural. | `Self-led project` (filtro `Self-led`). | `My own project` (filtro `Mine`). | A. Para Vaulto y Encorely (cofundados), `Own product` del campo `client` ya funciona; el problema es la etiqueta. |
| D6 | `LATAM` (Vaulto, summary y location). | Mantener `LATAM`. | `Latin America`. | B en prosa; A en la etiqueta corta. |
| D7 | `Vape & Friends` (título del proyecto y post) frente a `Vape and Friends` (cliente, testimonio, alt). Igual en ES. | `Vape & Friends` en todas partes. | `Vape and Friends` en todas partes. | Usa el nombre oficial de la marca. |
| D8 | Puntos suspensivos: `…` (mayoría) frente a `...` (`terminal.opening`, `clippy.appearing`, `clippy.confused`). | `…` en todo. | `...` en las líneas de terminal/Clippy (estética retro). | A, salvo que quieras la estética de terminal. |
| D9 | Apóstrofos y comillas: rectos `'` en frases y curvas `“ ”` en citas. | Mantener la mezcla (ya consistente por tipo). | Todo curvo (`’`). Cientos de cambios. | A. |
| D10 | Título de la home: `Full-Stack & Automation Developer` frente a `Full-stack and automation services` / `About me: full-stack developer` (SEO). | Mantener: cargo en mayúscula, resto en sentence case. | Unificar todo en title case (afecta a ~12 títulos). | A. |
| D11 | `Digital Accelerator Intern` (cargo). | Mantener. | `Digital Accelerator (Internship)` para clarificar que es práctica profesional. | A; ya queda claro con `Intern`. |
| D12 | `Open to job opportunities and freelance projects` (home) frente a `Available for projects` (OS). | Dejar como están (el ES es igual). | Igualar en `Open to roles and freelance projects`. | A. |

## Discrepancias ES/EN

Cosas que el EN hace distinto del ES o que el ES tiene mal. No se corrige el ES.

| # | Dónde | ES | EN | Qué pasa |
|---|---|---|---|---|
| X1 | `profile.tagline` | `…desarrollador web en Medellín.` | `…web developer in Medellín, Colombia.` | El EN añade `Colombia`. Es razonable para público internacional; basta con confirmarlo. |
| X2 | `ui.os.aboutApp.stack` | `Tecnologías` | `Stack` | Mismo concepto con otro rótulo; el resto del sitio traduce `Tecnologías` por `Technologies`. |
| X3 | `pages.about.profile.mode` | `Modo` | `Status` | Rótulos distintos para el mismo campo (`Modo` frente a `Status`). El ES es el raro: el valor es disponibilidad. |
| X4 | `ui.os.settings.assistant` | `Agente del escritorio` | `Desktop agent` | Mismo problema en los dos idiomas: `agente` aquí y `asistente` en el resto (`Asistente ED`, `ED assistant`). Unificar en ambos. |
| X5 | `motila.summary` y `motila.solution` (ES) | `Colaboro…` repetido en las dos | repetido igual | Las dos frases dicen lo mismo (`Colaboro en funcionalidades y en su presencia en Facebook y TikTok`). Ya lo hereda el EN. |
| X6 | `ui.os.window.*`, `ui.os.steps.keyboard*`, `ui.os.settings.screensaverHelp` (ES) | `Intro`, `ratón` | `Enter`, `mouse` | El ES usa términos de España (`Intro`, `ratón`); en Colombia se dice `Enter` y `mouse`. |
| X7 | `ui.os.aboutApp.cvEs/cvEn` | `CV en español`, `CV in English` | `CV in Spanish`, `CV in English` | Correcto. El ES deja el nombre en inglés a propósito para que el visitante lo encuentre. Solo se anota para que no se corrija. |
| X8 | `vaulto.client` | `Proyecto propio` | `Own product` | El ES dice `proyecto`; el EN, `product`. Ver D5. |
| X9 | `pages.home.hero.lead` | `…en mi último semestre de Tecnología en Sistemas` | `…final semester of Systems Technology` | El EN traduce el programa; en `profile.bio` y `education` se deja el nombre en español con glosa. Unifica en la fila 6. |
| X10 | `green-holds-mexico.title` | `Green Holds México` | `Green Holds México` | Debería ser `Mexico` en EN (fila 23). |

## Cosas que no se tocan y por qué

- `Hi, I'm Emmanuel…`, `Let's talk.`, `Good relationships, better results.`, `Real work, visible process.`: tono cercano y natural, en línea con el resto del sitio.
- Las líneas de BIOS del escritorio van en inglés en ambos idiomas por diseño.
- Los títulos de las apps de EDAV OS en title case (`My Work`, `New Message`) son estilo Windows XP deliberado.
- Slugs EN de las rutas y del blog (`why-your-business-needs-a-website`, `how-seo-helps-your-business-grow`): correctos.
- El alt de la imagen OG EN (`lib/metadata.ts`) es correcto.

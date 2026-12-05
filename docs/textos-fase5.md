# Textos de la Fase 5: antes y después (para aprobación)

Formato: **Antes** / **Después**, ES y EN. Decisión de marca: `nav.brandName` = «edav» (el alias es la marca personal y es corto para la cabecera; el nombre completo aparece en `homeLink`, el JSON-LD y el título del sitio).

## Marca (content/ui.ts)

| Clave | Antes ES / EN | Después ES / EN |
|---|---|---|
| `nav.brandName` | EDAV OS / EDAV OS | edav / edav |
| `a11y.homeLink` | EDAV OS, inicio / EDAV OS, home | Emmanuel Dávila, inicio / Emmanuel Dávila, home |
| `footer.eyebrow` | EDAV OS · ONLINE / EDAV OS · ONLINE | edav · Medellín / edav · Medellín |
| `nav.startProject` | Iniciar proyecto / Start a project | Escríbeme / Get in touch |

Se mantiene «EDAV OS» en `footer.desktopMode` y `common.openOs` (enlace al escritorio). `ui.os` no se tocó.

## Perfil (content/profile.ts)

- `tagline` ES. Antes: «Soy desarrollador web en Medellín. Creo sitios y productos a la medida y automatizo procesos para reducir el trabajo repetitivo.» Después: «Soy Emmanuel, desarrollador web en Medellín. Construyo sitios y productos a la medida y automatizo lo repetitivo.»
- `tagline` EN. Antes: «I'm a web developer based in Medellín, Colombia. I build custom websites and digital products and automate repetitive business processes.» Después: «I'm Emmanuel, a web developer in Medellín, Colombia. I build custom websites and products and automate the repetitive stuff.»
- `availability` ES. Antes: «Disponible para proyectos freelance y nuevas oportunidades» Después: «Abierto a oportunidades laborales y proyectos freelance»
- `availability` EN. Antes: «Open to freelance projects and new opportunities» Después: «Open to job opportunities and freelance projects»

## Portada (content/pages.ts, bloque home)

Las claves nuevas conviven con las viejas hasta que se rehaga `home.tsx`.

### hero
- `eyebrow` (nuevo): edav · Medellín / edav · Medellín
- `title` (nuevo): «Hola, soy Emmanuel. Construyo para la web y automatizo lo repetitivo.» / «Hi, I'm Emmanuel. I build for the web and automate the repetitive stuff.»
- `lead` (nuevo): «Desarrollador en Medellín, en mi último semestre de Tecnología en Sistemas. Hago sitios y productos a la medida, y prefiero entender el proceso antes de abrir el editor.» / «Developer in Medellín, in my final semester of Systems Technology. I build custom websites and products, and I'd rather understand the process before opening the editor.»
- `primaryCta`. Antes: Hablemos de tu proyecto / Let's talk about your project. Después: Ver proyectos / See projects
- `windowTitle`. Antes: edav_os.exe. Después: whoami.exe
- `desktopNote`. Antes: «Este portafolio también funciona como un escritorio con ventanas, terminal y reproductor. Es opcional: el contenido es el mismo.» / «This portfolio also works as a desktop with windows, a terminal and a music player. It's optional: the content is the same.» Después: «¿Te gusta jugar? Este portafolio también existe como escritorio con ventanas, terminal y música: EDAV OS. El contenido es el mismo.» / «Like to explore? This portfolio also exists as a desktop with windows, a terminal and music: EDAV OS. Same content.»
- `cvCta` sin cambios (Descargar CV / Download CV).

### ownWork (nuevo)
- eyebrow: Productos propios / Own products
- title: «Lo que construyo por mi cuenta, con otros.» / «What I build on my own, with others.»
- copy: «Vaulto, Encorely y otros productos que armo con otros desarrolladores. Aquí aprendo haciendo: producto, decisiones y código compartido.» / «Vaulto, Encorely and other products I build with other developers. This is where I learn by doing: product, decisions and shared code.»
- cta: Ver los productos / See the products

### clientWork (nuevo)
- eyebrow: Trabajo con clientes / Client work
- title: «Sitios y tiendas para marcas reales.» / «Websites and stores for real brands.»
- copy: «E-commerce, sitios corporativos y rediseños en Colombia, México y Estados Unidos.» / «E-commerce, corporate websites and redesigns in Colombia, Mexico and the United States.»
- cta: Ver todos ({count}) / See all ({count})

### experience (nuevo; solo lo ya dicho en profile.bio)
- eyebrow: Experiencia / Experience
- title: «Aprendí construyendo, también por dentro de una empresa.» / «I learned by building, including from inside a company.»
- copy: «En mi práctica como Acelerador Digital en Servicios Nutresa participé en la migración y modernización de soluciones internas con Microsoft 365: Power Apps, Power BI y SharePoint.» / «During my Digital Accelerator internship at Servicios Nutresa, I contributed to migrating and modernizing internal solutions with Microsoft 365: Power Apps, Power BI and SharePoint.»

### about
- title. Antes: Curioso por naturaleza. Práctico por oficio. / Curious by nature. Practical by trade. Después: «Curioso por naturaleza, autodidacta por costumbre.» / «Curious by nature, self-taught by habit.»
- párrafo 2. Antes: «Trabajo con marcas, emprendimientos y equipos que valoran el detalle, la comunicación clara y una solución que puedan sostener en el tiempo.» / «I work with brands, startups and teams that value attention to detail, clear communication and a solution they can maintain over time.» Después: «Aprendo por mi cuenta y propongo mejoras más allá de lo asignado. Fuera del código, la música es parte de mi proceso.» / «I learn on my own and propose improvements beyond what I'm assigned. Outside of code, music is part of my process.»

### now
- eyebrow. Antes: Sonando ahora / Now playing. Después: Ahora / Now
- title. Antes: El soundtrack detrás del código. / The soundtrack behind the code. Después: «Lo que estoy escuchando.» / «What I'm listening to.»
- copy. Antes: «Una pequeña ventana a lo que suena mientras programo y resuelvo problemas.» / «A small window into what's playing while I code and solve problems.» Después: «La música es parte de mi proceso. Esto es lo que suena mientras programo.» / «Music is part of my process. This is what's playing while I code.»

### services (sección secundaria)
- eyebrow. Antes: Servicios / Services. Después: Para clientes / For clients
- title. Antes: Una web que trabaja para ti, y procesos que se hacen solos. / A website that works for you, and processes that run themselves. Después: «¿Necesitas un sitio o automatizar algo?» / «Need a website or something automated?»
- copy. Antes: «Del sitio o la tienda a la automatización del trabajo repetitivo: entiendo el proceso antes de construir y dejo todo documentado.» / «From the website or store to automating repetitive work: I understand the process before building and document everything.» Después: «También tomo proyectos freelance: sitios, tiendas y automatización de procesos. Entiendo el proceso antes de construir y dejo todo documentado.» / «I also take freelance projects: websites, stores and process automation. I understand the process before building and document everything.»

### finalCta
- eyebrow. Antes: Nuevo proyecto.exe / New project.exe. Después: Contacto / Contact
- title. Antes: ¿Tienes una idea dando vueltas? / Got an idea on your mind? Después: Hablemos. / Let's talk.
- copy. Antes: «Cuéntame qué quieres construir o qué proceso quieres automatizar. Si prefieres revisar mi perfil primero, aquí tienes el CV y mis canales directos.» / «Tell me what you want to build or which process you want to automate. If you'd rather check my profile first, here are my CV and direct channels.» Después: «Si tienes una vacante, un proyecto o solo una idea, escríbeme. Aquí también están mi CV y mis canales directos.» / «If you have a role, a project or just an idea, write to me. My CV and direct channels are here too.»
- cta. Antes: Iniciar una conversación / Start a conversation. Después: Escríbeme / Get in touch

## Páginas de proyecto (M1)

Se elimina la FAQ generada por plantilla y su JSON-LD `FAQPage`, y las claves `project.faqTitle`, `faqWhat`, `faqTech`, `faqSimilar`, `faqSimilarAnswer` y `common.faq` (ya sin uso). La FAQ de `/servicios` no cambia.

## README (M6)

Título «edav · portafolio de Emmanuel Dávila»; descripción de los dos modos (web en `/`, escritorio EDAV OS en `/os/`); sin «EDAV Desktop 98» ni «la portada funciona como un sistema operativo»; sección Tests con E2E (`e2e:os`, `e2e:pocket`) y smoke.

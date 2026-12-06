import Image from "next/image";
import Link from "next/link";
import { Icon } from "@/components/icons";
import { MusicWidget } from "@/components/music-widget";
import { ModeLink } from "@/components/shell/mode-link";
import { ContactKit, Cta, JsonLd, Panel, ProjectCard, SectionHeading, Window } from "@/components/ui";
import { experience, experienceSince } from "@/content/experience";
import { pageFor } from "@/content/pages";
import { profile, technologies } from "@/content/profile";
import { caseStudies, clientProjects, ownProjects } from "@/content/projects";
import { href } from "@/content/routes";
import { services, testimonials } from "@/content/services";
import { cvHref, siteUrl } from "@/content/site";
import { stats } from "@/content/stats";
import type { Locale } from "@/content/types";
import { format, uiFor } from "@/content/ui";
import { formatPeriod } from "@/lib/i18n/format";
import { buildMetadata, defaultTitle } from "@/lib/metadata";
import { modeIndex } from "@/lib/mode-index";

/** La portada conserva su título absoluto (nombre + posicionamiento, CNT-01). */
export function homeMetadata(locale: Locale) {
  return buildMetadata({ route: "home", locale, title: defaultTitle(locale), absoluteTitle: true, description: pageFor(locale, "home").seo.description });
}

/** Tarjetas de la portada: suficientes para mostrar el rango sin duplicar /proyectos/. */
const OWN_LIMIT = 6;
const CLIENT_LIMIT = 6;

/**
 * Portada (Server Component), pensada para quien decide si llamar: primero qué hago y qué construí
 * (productos propios y trabajo con clientes), luego quién soy, y al final lo secundario (servicios).
 * Todo su contenido sale en el HTML inicial (SEO-01 / PERF-01). El escritorio vive en `/os/`: la
 * portada solo lo enlaza (`prefetch={false}`), sin descargar nada del SO antes de que el visitante lo pida.
 * Cifras y posicionamiento salen de `content/` (CNT-01 / CNT-02 / COD-02).
 */
export function HomeView({ locale }: { locale: Locale }) {
  const page = pageFor(locale, "home");
  const common = uiFor(locale, "common");
  const a11y = uiFor(locale, "a11y");
  const music = uiFor(locale, "music");
  const serviceSchema = {
    "@context": "https://schema.org",
    "@type": "ProfessionalService",
    name: `${profile.name} — ${profile.headline[locale]}`,
    url: siteUrl,
    email: profile.contact.email,
    areaServed: "CO",
    serviceType: services.map((service) => service.title[locale]),
  };
  const facts = [
    { value: format(common.since, { year: experienceSince }), label: page.hero.sinceLabel },
    ...stats.map((stat) => ({ value: stat.value, label: stat.label[locale] })),
  ];
  const own = ownProjects().slice(0, OWN_LIMIT);
  const clients = clientProjects().slice(0, CLIENT_LIMIT);
  const projectsHref = href("projects", locale);

  return <>
    <JsonLd data={serviceSchema}/>
    <section className="hero section-shell" aria-labelledby="hero-title">
      <div className="hero-grid">
        <div className="hero-copy">
          <p className="eyebrow hero-eyebrow">{page.hero.eyebrow}</p>
          <h1 id="hero-title">{page.hero.title}</h1>
          <p className="hero-lead">{page.hero.lead}</p>
          <div className="button-row">
            <Cta href="#productos">{page.hero.primaryCta}</Cta>
            <a className="button button-secondary" href={cvHref[locale]} type="application/pdf">{page.hero.cvCta}<Icon name="download"/></a>
          </div>
          <ContactKit locale={locale} className="hero-contact"/>
          <ul className="hero-facts">{facts.map((fact) => <li key={fact.label}><strong>{fact.value}</strong> {fact.label}</li>)}</ul>
        </div>
        <div className="hero-visual">
          <Window title={page.hero.windowTitle} className="hero-window">
            <div className="terminal-line"><span>{"C:\\EDAV>"}</span> {"whoami"}</div>
            <div className="profile-chip"><div className="avatar" aria-hidden="true">ED</div><div><strong>{profile.name}</strong><p>{profile.shortHeadline[locale]} · {profile.location[locale]}</p><p className="status-pill">{profile.availability[locale]}</p></div></div>
            <div className="terminal-line"><span>{"C:\\EDAV>"}</span> {"start edavos"}</div>
            <p className="terminal-output">{page.hero.desktopNote}</p>
            <ModeLink className="experience-switch" index={modeIndex(locale)} locale={locale}><Icon name="code"/> {common.openOs}</ModeLink>
          </Window>
        </div>
      </div>
    </section>

    <section className="ticker" aria-label={a11y.techTicker}><div>{[...technologies, ...technologies].map((tech, index) => <span key={`${tech}-${index}`} aria-hidden={index >= technologies.length || undefined}>{tech}<i aria-hidden="true">✦</i></span>)}</div></section>

    <section className="section-shell section-block" id="productos" aria-labelledby="productos-title">
      <div className="section-heading"><p className="eyebrow">{page.ownWork.eyebrow}</p><h2 id="productos-title">{page.ownWork.title}</h2><p>{page.ownWork.copy}</p></div>
      <div className="project-grid project-grid-3">{own.map((project) => <ProjectCard key={project.slug} project={project} locale={locale}/>)}</div>
      <div className="center-action"><Cta href={projectsHref} secondary>{page.ownWork.cta}</Cta></div>
    </section>

    <section className="section-shell section-block" id="clientes" aria-labelledby="clientes-title">
      <div className="section-heading"><p className="eyebrow">{page.clientWork.eyebrow}</p><h2 id="clientes-title">{page.clientWork.title}</h2><p>{page.clientWork.copy}</p></div>
      <div className="project-grid project-grid-3">{clients.map((project) => <ProjectCard key={project.slug} project={project} locale={locale}/>)}</div>
      <div className="center-action"><Cta href={projectsHref}>{format(page.clientWork.cta, { count: caseStudies.length })}</Cta></div>
    </section>

    <section className="section-shell section-block split-section" aria-labelledby="sobre-mi-title">
      <div>
        <div className="section-heading"><p className="eyebrow">{page.about.eyebrow}</p><h2 id="sobre-mi-title">{page.about.title}</h2></div>
        {page.about.paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
        <Cta href={href("about", locale)} secondary>{page.about.cta}</Cta>
      </div>
      <Panel className="experience-panel">
        <p className="eyebrow">{page.experience.eyebrow}</p>
        <h3>{page.experience.title}</h3>
        <p>{page.experience.copy}</p>
        <ul className="experience-list">{experience.map((entry) => <li key={entry.id}><time>{formatPeriod(entry.start, entry.end, common.present, locale)}</time><strong>{entry.role[locale]}</strong><span>{entry.organization}</span></li>)}</ul>
      </Panel>
    </section>

    <section className="section-shell section-block now-section"><div><SectionHeading eyebrow={page.now.eyebrow} title={page.now.title}/><p>{page.now.copy}</p><Link className="text-link" href={href("now", locale)}>{page.now.cta} <Icon name="arrow"/></Link></div><MusicWidget copy={music}/></section>

    <section className="services-section section-block" aria-labelledby="servicios-title"><div className="section-shell">
      <div className="section-heading"><p className="eyebrow">{page.services.eyebrow}</p><h2 id="servicios-title">{page.services.title}</h2><p>{page.services.copy}</p></div>
      <div className="services-grid">{services.map((service, index) => <article className="service-card" key={service.slug}><Icon name={index === 1 ? "folder" : index === 3 ? "spark" : "code"}/><h3>{service.title[locale]}</h3><p>{service.description[locale]}</p><Link className="text-link" href={`${href("services", locale)}#${service.slug}`}>{page.services.cta} <Icon name="arrow"/></Link></article>)}</div>
    </div></section>

    <section className="section-shell section-block" aria-labelledby="testimonios-title"><div className="section-heading"><p className="eyebrow">{page.testimonials.eyebrow}</p><h2 id="testimonios-title">{page.testimonials.title}</h2></div><div className="testimonials-grid">{testimonials.map((item) => <blockquote className="testimonial" key={item.name}><div className="quote-mark" aria-hidden="true">“</div><p>{item.quote[locale]}</p><footer><Image src={item.logo} alt={format(a11y.logoOf, { name: item.name })} width={52} height={52}/><div><cite>{item.name}</cite><span>{item.project[locale]}</span></div></footer></blockquote>)}</div></section>

    <section className="section-shell final-cta" aria-labelledby="cta-title"><div><p className="eyebrow">{page.finalCta.eyebrow}</p><h2 id="cta-title">{page.finalCta.title}</h2><p>{page.finalCta.copy}</p><ContactKit locale={locale} className="contact-kit-dark"/></div><Cta href={href("contact", locale)}>{page.finalCta.cta}</Cta></section>
  </>;
}

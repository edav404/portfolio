"use client";

import { FormEvent, useState } from "react";
import { useSearchParams } from "next/navigation";
import { OTHER_SERVICE, otherServiceLabel, resolveServiceSlug, services } from "@/content/services";
import { contactErrorCodes, type ContactErrorCode } from "@/content/contact-errors";
import { CONTACT_ENDPOINT, submitContact } from "@/lib/contact/submit";
import { statusAnchor } from "@/lib/contact/native";
import { useLocale } from "@/lib/i18n/locale-context";

type FormState = "idle" | "sending" | "success" | "error";

/** Textos del formulario ya resueltos por el servidor (`uiFor(locale, "contactForm")`). */
export type ContactFormCopy = {
  name: string; namePlaceholder: string; email: string; emailPlaceholder: string;
  service: string; servicePlaceholder: string; message: string; messagePlaceholder: string;
  honeypot: string; submit: string; sending: string; success: string; network: string; generic: string;
  rateLimitedWait: string;
  waitUnits: { second: string; seconds: string; minute: string; minutes: string };
  errors: Record<ContactErrorCode, string>;
};

/** Códigos que devuelve `/api/contact` (mismos que `contactErrorCodes` de content/ui.ts; lo comprueba un test). */
export type { ContactErrorCode };

type ContactFormProps = {
  copy: ContactFormCopy;
  /** Slug (o título antiguo) del servicio a preseleccionar. */
  defaultService?: string | null;
};

export function ContactForm({ copy, defaultService }: ContactFormProps) {
  const locale = useLocale();
  const [state, setState] = useState<FormState>("idle");
  const [message, setMessage] = useState("");
  const preselected = resolveServiceSlug(defaultService) ?? "";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    if (!form.reportValidity()) return;
    setState("sending");
    setMessage("");
    const result = await submitContact(new FormData(form), copy);
    if (result.ok) {
      setState("success");
      setMessage(copy.success);
      form.reset();
    } else {
      setState("error");
      setMessage(result.message);
    }
  }

  return (
    <form className="contact-form" method="post" action={CONTACT_ENDPOINT} onSubmit={submit} noValidate>
      <input type="hidden" name="locale" value={locale} />
      <div className="form-row">
        <label>{copy.name}<input name="name" autoComplete="name" minLength={2} required placeholder={copy.namePlaceholder} /></label>
        <label>{copy.email}<input name="email" type="email" autoComplete="email" required placeholder={copy.emailPlaceholder} /></label>
      </div>
      <label>{copy.service}
        {/* `key` fuerza el valor por defecto si cambia `?servicio=` sin recargar la página. */}
        <select key={preselected} name="service" defaultValue={preselected}>
          <option value="" disabled>{copy.servicePlaceholder}</option>
          {services.map((service) => <option key={service.slug} value={service.slug}>{service.title[locale]}</option>)}
          <option value={OTHER_SERVICE}>{otherServiceLabel[locale]}</option>
        </select>
      </label>
      <label>{copy.message}<textarea name="message" minLength={20} required rows={6} placeholder={copy.messagePlaceholder} /></label>
      <label className="honeypot" aria-hidden="true">{copy.honeypot}<input name="website" tabIndex={-1} autoComplete="off" /></label>
      <button className="button" type="submit" disabled={state === "sending"}>{state === "sending" ? copy.sending : copy.submit}</button>
      {/* Región viva siempre presente para que los lectores de pantalla anuncien el cambio. */}
      <p className={message ? `form-message ${state}` : "sr-only"} role="status">{message}</p>
      {/* Sin JavaScript, el servidor vuelve aquí con `?enviado=1`/`?error=<code>#estado-…`: `:target` muestra el mensaje (HTML estático). */}
      <p id={statusAnchor({ ok: true })} className="form-message success form-status-target">{copy.success}</p>
      {contactErrorCodes.map((code) => <p key={code} id={statusAnchor({ ok: false, code })} className="form-message error form-status-target">{copy.errors[code]}</p>)}
    </form>
  );
}

/** Variante para `/contacto/`: lee `?servicio=<slug>` de la URL. Debe ir dentro de `<Suspense>`. */
export function ContactFormFromQuery({ copy }: { copy: ContactFormCopy }) {
  const searchParams = useSearchParams();
  return <ContactForm copy={copy} defaultService={searchParams.get("servicio")} />;
}

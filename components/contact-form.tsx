"use client";

import { FormEvent, useEffect, useState, useSyncExternalStore } from "react";
import { useSearchParams } from "next/navigation";
import { OTHER_SERVICE, otherServiceLabel, resolveServiceSlug, services } from "@/content/services";
import { contactErrorCodes, type ContactErrorCode } from "@/content/contact-errors";
import { CONTACT_ENDPOINT, submitContact } from "@/lib/contact/submit";
import { CONTACT_ENCTYPE, CONTACT_LIMITS, cleanContactUrl, readContactStatus, statusAnchor } from "@/lib/contact/native";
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

const noopSubscribe = () => () => {};
/** `false` en el servidor y en la hidratación; `true` ya en el cliente (para `noValidate` e `is-hydrated`). */
function useHydrated(): boolean {
  return useSyncExternalStore(noopSubscribe, () => true, () => false);
}

export function ContactForm({ copy, defaultService }: ContactFormProps) {
  const locale = useLocale();
  const [state, setState] = useState<FormState>("idle");
  const [message, setMessage] = useState("");
  const preselected = resolveServiceSlug(defaultService) ?? "";
  const hydrated = useHydrated();

  // Resultado de un envío nativo previo (`?enviado=1` / `?error=<code>`): un único mensaje en la región viva,
  // y se limpia la URL para que un reenvío o un enlace `#formulario` no lo reviva.
  useEffect(() => {
    const outcome = readContactStatus(window.location.search);
    if (!outcome) return;
    // Diferido: lee una fuente externa (la URL) y no debe encadenar renders dentro del efecto.
    queueMicrotask(() => {
      setState(outcome.ok ? "success" : "error");
      setMessage(outcome.ok ? copy.success : copy.errors[outcome.code]);
    });
    window.history.replaceState(window.history.state, "", cleanContactUrl(window.location.pathname, window.location.search));
  }, [copy]);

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
    <form className={hydrated ? "contact-form is-hydrated" : "contact-form"} method="post" action={CONTACT_ENDPOINT} encType={CONTACT_ENCTYPE} onSubmit={submit} noValidate={hydrated}>
      <input type="hidden" name="locale" value={locale} />
      <div className="form-row">
        <label>{copy.name}<input name="name" autoComplete="name" minLength={CONTACT_LIMITS.name.min} maxLength={CONTACT_LIMITS.name.max} required placeholder={copy.namePlaceholder} /></label>
        <label>{copy.email}<input name="email" type="email" autoComplete="email" maxLength={CONTACT_LIMITS.email.max} required placeholder={copy.emailPlaceholder} /></label>
      </div>
      <label>{copy.service}
        {/* `key` fuerza el valor por defecto si cambia `?servicio=` sin recargar la página. */}
        <select key={preselected} name="service" defaultValue={preselected}>
          <option value="" disabled>{copy.servicePlaceholder}</option>
          {services.map((service) => <option key={service.slug} value={service.slug}>{service.title[locale]}</option>)}
          <option value={OTHER_SERVICE}>{otherServiceLabel[locale]}</option>
        </select>
      </label>
      <label>{copy.message}<textarea name="message" minLength={CONTACT_LIMITS.message.min} maxLength={CONTACT_LIMITS.message.max} required rows={6} placeholder={copy.messagePlaceholder} /></label>
      <label className="honeypot" aria-hidden="true">{copy.honeypot}<input name="website" tabIndex={-1} autoComplete="off" /></label>
      <button className="button" type="submit" disabled={state === "sending"}>{state === "sending" ? copy.sending : copy.submit}</button>
      {/* Región viva siempre presente para que los lectores de pantalla anuncien el cambio. */}
      <p className={message ? `form-message ${state}` : "sr-only"} role="status">{message}</p>
      {/* Sin JavaScript, el servidor vuelve aquí con `?enviado=1`/`?error=<code>#estado-…`: `:target` muestra el mensaje (HTML estático). */}
      <p id={statusAnchor({ ok: true })} className="form-message success form-status-target" tabIndex={-1}>{copy.success}</p>
      {contactErrorCodes.map((code) => <p key={code} id={statusAnchor({ ok: false, code })} className="form-message error form-status-target" tabIndex={-1}>{copy.errors[code]}</p>)}
    </form>
  );
}

/** Variante para `/contacto/`: lee `?servicio=<slug>` de la URL. Debe ir dentro de `<Suspense>`. */
export function ContactFormFromQuery({ copy }: { copy: ContactFormCopy }) {
  const searchParams = useSearchParams();
  return <ContactForm copy={copy} defaultService={searchParams.get("servicio")} />;
}

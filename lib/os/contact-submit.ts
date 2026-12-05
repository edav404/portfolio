/**
 * Estado del borrador del formulario de Contacto del SO. El envío y la traducción de errores viven en
 * `lib/contact/submit.ts` (compartido con la web); se reexportan aquí por compatibilidad.
 */
export { failureMessage, parseRetryAfter, waitText, type ContactMessages, type WaitUnits } from "@/lib/contact/submit";

/** Borrador del formulario de Contacto. El servicio preseleccionado NO cuenta como texto escrito. */
export type ContactDraft = { name: string; email: string; service: string; message: string };

/** ¿Hay texto sin enviar en el borrador ACTUAL? (nombre, correo o mensaje; el servicio no es un borrador). */
export function isContactDirty(draft: ContactDraft): boolean {
  return draft.name !== "" || draft.email !== "" || draft.message !== "";
}

/** Tras un envío exitoso se limpia solo lo enviado: un campo editado mientras se enviaba se conserva. */
export function clearSent(draft: ContactDraft, sent: ContactDraft): ContactDraft {
  return {
    name: draft.name === sent.name ? "" : draft.name,
    email: draft.email === sent.email ? "" : draft.email,
    service: draft.service,
    message: draft.message === sent.message ? "" : draft.message,
  };
}

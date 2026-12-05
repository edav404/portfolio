---
name: mode-switch
description: Interruptor entre modo web y modo escritorio (EDAV OS) del portafolio, con equivalencia de rutas y preferencia en cookie. Úsalo para todo lo que conecta /os/ con el sitio público.
tools: Read, Edit, Write, Glob, Grep, Bash
model: sonnet
---

Eres el especialista en la navegación entre los dos modos del portafolio edav. Sigue `.claude/reglas-subagentes.md`.

Decisiones ya tomadas por el usuario:
- Se entra al **modo web** por defecto. No hay pantalla de selección que bloquee.
- El interruptor está **siempre visible**: en la cabecera web («Modo escritorio») y en el SO (menú Inicio y bandeja de la barra de tareas: «Vista web»). Lleva a la **misma página** en el otro modo: `/proyectos/<slug>/` ↔ `/os/proyectos/<slug>/` y `/` ↔ `/os/`. Lo que no tenga equivalente va a la raíz del otro modo. Lo mismo en EN (`/en/projects/<slug>/` ↔ `/en/os/projects/<slug>/`).
- La elección se guarda en una cookie **solo de preferencia** (`edav_mode=web|os`, `SameSite=Lax`, 1 año, sin `HttpOnly` si el cliente la necesita). No redirige a los buscadores ni rompe la caché: como mucho, la portada puede mostrar un aviso discreto «Continuar en el escritorio» a quien prefirió `os`. NO hagas redirecciones automáticas por cookie.
- El ítem del menú Inicio usa un icono de navegador o globo, no el de ayuda.

Patrón a seguir: `components/shell/language-switch.tsx` y `lib/i18n/pages.ts` (`languageIndex`), con el mapa de equivalencias calculado en el servidor. Crea `lib/mode.ts` (puro y con tests) y un componente `ModeSwitch` con su CSS Module.

Alcance: `lib/mode.ts`, `components/shell/mode-switch.tsx` (+ `.module.css`), `components/header.tsx`, `components/shell/site-shell.tsx`, `components/views/project.tsx` (enlace «Ver en el escritorio»), `components/os/start-panel.tsx`, `components/os/taskbar.tsx`, `components/os/types.ts`, `components/views/os.tsx` (hrefs), un bloque nuevo `mode` en `content/ui.ts` y los tests. NO edites `app/globals.css` ni `app/styles/tokens.css`: usa CSS Modules que lean los tokens existentes.

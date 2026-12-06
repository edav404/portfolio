# Despliegue de la Fase 6 (runbook)

Complementa [`despliegue-coolify.md`](./despliegue-coolify.md) (alta del recurso) y el Paso 1 de [`plan-fases-6-8.md`](./plan-fases-6-8.md). Aquí solo está el orden de salida y las comprobaciones.

## 1. Credenciales: variables de entorno o `private/coolify.env`

**Opción recomendada: variables de entorno de usuario de Windows.** Las comparten `npm run deploy` y el MCP de Coolify (`.mcp.json`, que solo contiene `${COOLIFY_URL}` y `${COOLIFY_TOKEN}`, sin secretos). Se definen en una terminal propia, nunca en el chat:

```powershell
[Environment]::SetEnvironmentVariable("COOLIFY_URL", "https://<panel de Coolify>", "User")
$t = Read-Host "Token de Coolify" -MaskInput; [Environment]::SetEnvironmentVariable("COOLIFY_TOKEN", $t, "User"); Remove-Variable t
```

Después, cerrar y volver a abrir Claude Code (y la terminal) para que las lea, y aprobar el servidor `coolify` cuando lo pida. `COOLIFY_APP_UUID` se añade igual cuando exista la aplicación. MCP: activarlo en Settings → Advanced → «API and MCP» → MCP server: Enabled (si no, `/mcp` da 404). Ámbitos del token para el MCP: `read`, `write` (crear la aplicación) y `deploy`; `read:sensitive` solo si hacen falta logs. Revocar `write` cuando ya no se necesite.

**Alternativa: `private/coolify.env`.** Archivo local, ignorado por git (`/private/`). Nunca se pega en chats, issues ni logs. Si existe, sus valores mandan sobre los del entorno.

```
COOLIFY_URL=https://<panel de Coolify>
COOLIFY_TOKEN=<token de API>
COOLIFY_APP_UUID=<uuid de la aplicación>
# Opcionales, para purgar la caché tras desplegar:
CF_ZONE_ID=<id de la zona>
CF_API_TOKEN=<token con permiso Cache Purge limitado a la zona>
```

- **Token de Coolify:** Keys & Tokens → API tokens. Debe tener permiso de **despliegue** (`deploy`) y lectura; no hace falta `root`. Antes, activar la API en Settings → Advanced → API Access.
- **UUID:** abrir la aplicación en Coolify; está en la URL (`/project/.../application/<uuid>`) y en la pestaña de configuración.
- **Cloudflare:** el token solo necesita *Zone → Cache Purge → Purge*, restringido a la zona de `edav.com.co`.
- Prueba en seco: `npm run deploy -- --dry-run` (muestra los pasos con el token enmascarado y no llama a nada).
- `COOLIFY_URL` debe ser `https://` (http solo con `localhost`/`127.0.0.1`, para pruebas) y sin credenciales, ruta, query ni fragmento: el script se niega antes de enviar el token. `--site` se valida igual y los errores nunca repiten lo escrito; los fallos de red solo muestran la operación y un código (`ECONNREFUSED`, `ENOTFOUND`…).

## 2. Variables a revisar en Coolify

Nombres reales (`.env.example` y el código de `lib/`):

| Grupo | Variables |
|---|---|
| Sitio | `NEXT_PUBLIC_SITE_URL=https://edav.com.co` (marcar como *Build Variable*) |
| Contacto (SMTP) | `CONTACT_RECIPIENT`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE` (opc.), `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` (opc.) |
| Last.fm | `LASTFM_API_KEY`, `LASTFM_SHARED_SECRET`, `LASTFM_USERNAME` |
| IP del cliente | `CLIENT_IP_HEADER` (`cf-connecting-ip` solo si el origen no es alcanzable sin pasar por Cloudflare), `TRUSTED_PROXY_HOPS` (1 con solo Traefik). Leer [`seguridad-proxies.md`](./seguridad-proxies.md) antes de tocarlas |

No hace falta `CSP_REPORT_ONLY`: la CSP sale en enforcement.

## 3. Orden de salida

**Un solo disparador: el Auto Deploy de Coolify al fusionar en `main`** (ver [`despliegue-coolify.md`](./despliegue-coolify.md) §3). `npm run deploy` sin flags NO se usa tras un merge (dispararía un segundo despliegue).

1. PR `fase/5-dos-modos` → `main` (ya contiene la Fase 4). Resumen, checklist e informe de fase en la descripción.
2. CI en verde (`check`, smoke, `os-e2e`). Sin CI verde no se fusiona.
3. Anotar en Coolify la imagen/despliegue actual (para la vuelta atrás) y fusionar. Coolify despliega solo.
4. `npm run deploy -- --verify-only`: **no dispara nada**. Espera a que `/api/health/` responda 200 con `{"status":"ok"}` (sin seguir redirecciones) y purga Cloudflare si hay credenciales. La app no expone `buildId` ni cabecera de build, así que solo se comprueba la salud; confirma en el panel de Coolify que el despliegue nuevo terminó antes de dar por bueno el resultado (si el contenedor anterior sigue vivo, la salud ya responde). Opciones: `--site`, `--timeout-min` (número > 0), `--dry-run`.
5. Verificación remota (sección 4).

**Redeploy manual (sin merge)**: `npm run deploy` (añadir `-- --force` solo si hay que reconstruir sin caché). Pide el despliegue por la API, sondea hasta `finished`, espera la salud y purga Cloudflare.

## 4. Verificación remota

```
npm run smoke -- https://edav.com.co
node scripts/csp-check.mjs https://edav.com.co
curl -sI https://edav.com.co/ ; curl -sI https://edav.com.co/en/ ; curl -sI "https://edav.com.co/os/?_rsc=x"
```

- **Cabeceras sin duplicados** (Next, Traefik y Cloudflare a la vez): `Strict-Transport-Security` una sola vez; `Vary` sin valores repetidos; `Cache-Control` único en HTML, RSC (`_rsc`) y `/api/`.
- **Prueba RSC por el borde** (docs/arquitectura-os.md §7 O12, pendiente 1 del pulido): para una misma ruta (p. ej. `/os/`) hacer GET en variante HTML (`curl -s -D - -o /dev/null https://edav.com.co/os/`) y en variante RSC (`curl -s -D - -o /dev/null -H "RSC: 1" "https://edav.com.co/os/?_rsc=x"`). Comparar `Content-Type` (`text/html` frente a `text/x-component`), `Vary` (debe incluir `RSC`) y `Cache-Control`; cada variante debe devolver su tipo y nunca la otra. **Repetir invirtiendo el orden de calentamiento**: primero HTML y luego RSC, después purgar y calentar primero RSC y luego HTML, comprobando también `cf-cache-status`. Si Cloudflare sirve una variante por la otra, el corte no procede.
- **Formulario de contacto:** un envío real con JS y otro sin JS (desactivado en el navegador); comprobar que llega el correo y que solo hay un resultado tras el 303.
- **Open Graph:** pegar la URL en LinkedIn Post Inspector (y volver a rastrear si hay caché antigua).
- **Last.fm:** la portada del disco aparece en `/os/`.

## 5. Si la CSP bloquea algo

`csp:check` remoto delata scripts inyectados por Cloudflare. En el panel de Cloudflare desactivar, según aparezca:

- **Rocket Loader** (Speed → Optimization).
- **Email Address Obfuscation** (Scrape Shield).
- **Web Analytics** automático (Analytics & Logs → Web Analytics, quitar el sitio o la inyección automática).

Nunca se abre `script-src` sin más; si hace falta, hash o nonce y revisión.

## 6. Vuelta atrás

En Coolify: Deployments → elegir el despliegue anterior (imagen anotada en el paso 3) → *Redeploy*. Después `curl -I https://edav.com.co/api/health/`, purgar la caché de Cloudflare y repetir `npm run smoke -- https://edav.com.co`.

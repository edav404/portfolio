// Genera public/og/default-{es,en}.png (1200x630) a partir de un SVG con fuentes genéricas del sistema.
// Uso: node scripts/make-og.mjs   (usa `sharp`, ya presente en node_modules vía Next).
import { mkdir } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const out = join(dirname(fileURLToPath(import.meta.url)), "..", "public", "og");

// Líneas del rol: deben caber a la izquierda de la ventana (x < 660).
const roles = { es: ["Desarrollador Full Stack", "y de automatización"], en: ["Full-Stack &amp; Automation", "Developer"] };
const SANS = "'Segoe UI', 'Helvetica Neue', Arial, sans-serif";
const MONO = "Consolas, 'Courier New', monospace";

function svg(locale) {
  const role = roles[locale];
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs>
    <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
      <path d="M40 0H0V40" fill="none" stroke="#2257e7" stroke-opacity="0.09" stroke-width="1"/>
    </pattern>
    <linearGradient id="bar" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#2257e7"/><stop offset="1" stop-color="#4d7df0"/>
    </linearGradient>
  </defs>
  <rect width="1200" height="630" fill="#f7fbff"/>
  <rect width="1200" height="630" fill="url(#grid)"/>
  <rect x="0" y="0" width="14" height="630" fill="#2257e7"/>

  <text x="72" y="116" font-family="${MONO}" font-size="34" font-weight="700" fill="#2257e7">&lt;edav /&gt;</text>

  <rect x="68" y="272" width="420" height="22" fill="#c9ff48"/>
  <text x="72" y="214" font-family="${SANS}" font-size="84" font-weight="800" fill="#0b1b3a">Emmanuel</text>
  <text x="72" y="300" font-family="${SANS}" font-size="84" font-weight="800" fill="#0b1b3a">Dávila</text>

  <text x="72" y="384" font-family="${SANS}" font-size="40" font-weight="600" fill="#2257e7">${role[0]}</text>
  <text x="72" y="436" font-family="${SANS}" font-size="40" font-weight="600" fill="#2257e7">${role[1]}</text>
  <text x="72" y="560" font-family="${MONO}" font-size="30" fill="#0b1b3a" fill-opacity="0.75">edav.com.co</text>

  <!-- Ventana estilo XP: insinúa el modo escritorio -->
  <g transform="translate(700 150)">
    <rect x="10" y="12" width="420" height="320" rx="10" fill="#0b1b3a" fill-opacity="0.18"/>
    <rect width="420" height="320" rx="10" fill="#ece9d8" stroke="#0a3fbf" stroke-width="3"/>
    <path d="M0 10a10 10 0 0 1 10-10h400a10 10 0 0 1 10 10V50H0z" fill="url(#bar)"/>
    <text x="18" y="35" font-family="${SANS}" font-size="22" font-weight="700" fill="#ffffff">EDAV OS</text>
    <rect x="320" y="12" width="26" height="26" rx="4" fill="#e8eefc" stroke="#ffffff" stroke-width="1.5"/>
    <rect x="352" y="12" width="26" height="26" rx="4" fill="#e8eefc" stroke="#ffffff" stroke-width="1.5"/>
    <rect x="384" y="12" width="26" height="26" rx="4" fill="#e5533d" stroke="#ffffff" stroke-width="1.5"/>
    <rect x="16" y="66" width="388" height="238" fill="#ffffff" stroke="#7f9db9" stroke-width="2"/>
    <rect x="36" y="88" width="72" height="14" fill="#c9ff48"/>
    <text x="36" y="140" font-family="${MONO}" font-size="26" fill="#0b1b3a">$ whoami</text>
    <text x="36" y="182" font-family="${MONO}" font-size="26" fill="#2257e7">edav</text>
    <text x="36" y="224" font-family="${MONO}" font-size="26" fill="#0b1b3a">$ open /os_</text>
    <rect x="36" y="248" width="110" height="34" rx="5" fill="#2257e7"/>
    <text x="52" y="272" font-family="${SANS}" font-size="20" font-weight="700" fill="#ffffff">Start</text>
  </g>
</svg>`;
}

await mkdir(out, { recursive: true });
for (const locale of ["es", "en"]) {
  const source = Buffer.from(svg(locale));
  await sharp(source).png({ compressionLevel: 9 }).toFile(join(out, `default-${locale}.png`));
  console.log(`public/og/default-${locale}.png`);
}

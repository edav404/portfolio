// Genera las portadas placeholder de marca (SVG 1600x1000) de los proyectos que aún no tienen captura.
// Uso: node scripts/make-placeholders.mjs
// Salida: public/projects/placeholders/<slug>.svg (las sirve `coverOf()` de content/projects.ts).
// Los textos son neutros en idioma (nombre propio, tecnologías y año; nada de «Mobile app» en las páginas ES). La lista debe coincidir con
// los proyectos sin `image`: lo vigila tests/unit/projects-covers.test.ts. Al llegar la captura real basta
// con poner `image` en el proyecto (y borrar su entrada y su SVG). Las miniaturas del SO no necesitan
// WebP: thumbPath() devuelve el SVG tal cual (ya pesa unos pocos KB).
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const placeholders = [
  { slug: "vaulto", title: "Vaulto", category: "Expo · SQLCipher · PowerSync", year: "2026" },
  { slug: "encorely", title: "Encorely", category: "Expo · .NET · Kafka", year: "2026" },
  { slug: "motila", title: "Motila", category: "FastAPI · Nuxt · PostgreSQL", year: "2026" },
  { slug: "bot-recordatorios-ia", title: "Bot + n8n", category: "Telegram · Groq · PostgreSQL", year: "2026" },
];

const escape = (text) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

function svg({ slug, title, category, year }) {
  const size = title.length > 10 ? 150 : 190;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="1000" viewBox="0 0 1600 1000" role="img" aria-label="${escape(title)}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f7fbff"/><stop offset="1" stop-color="#dbe8ff"/></linearGradient>
    <pattern id="grid" width="50" height="50" patternUnits="userSpaceOnUse"><path d="M50 0H0V50" fill="none" stroke="#2257e7" stroke-opacity=".08"/></pattern>
  </defs>
  <rect width="1600" height="1000" fill="url(#bg)"/>
  <rect width="1600" height="1000" fill="url(#grid)"/>
  <rect x="120" y="120" width="1360" height="760" rx="18" fill="#f7fbff" stroke="#10214f" stroke-width="4"/>
  <path d="M138 120h1324a16 16 0 0 1 16 16V200H122V136a16 16 0 0 1 16-16z" fill="#2257e7"/>
  <rect x="120" y="200" width="1360" height="4" fill="#10214f"/>
  <circle cx="176" cy="160" r="12" fill="#c9ff48" stroke="#10214f" stroke-width="3"/>
  <circle cx="222" cy="160" r="12" fill="#f7fbff" stroke="#10214f" stroke-width="3"/>
  <circle cx="268" cy="160" r="12" fill="#f7fbff" stroke="#10214f" stroke-width="3"/>
  <text x="1424" y="170" text-anchor="end" font-family="ui-monospace, 'Cascadia Mono', Menlo, Consolas, monospace" font-size="28" fill="#f7fbff">${escape(slug)}.exe</text>
  <rect x="200" y="${470 - size * 0.78 + 20}" width="14" height="${size * 0.78}" fill="#c9ff48"/>
  <text x="240" y="470" font-family="'Segoe UI', Helvetica, Arial, sans-serif" font-weight="800" font-size="${size}" letter-spacing="-4" fill="#10214f">${escape(title)}</text>
  <text x="240" y="610" font-family="ui-monospace, 'Cascadia Mono', Menlo, Consolas, monospace" font-size="44" fill="#2257e7">${escape(category)}  /  ${escape(year)}</text>
  <rect x="240" y="690" width="260" height="14" rx="7" fill="#10214f" fill-opacity=".12"/>
  <rect x="240" y="730" width="420" height="14" rx="7" fill="#10214f" fill-opacity=".08"/>
</svg>
`;
}

const dir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../public/projects/placeholders");
await mkdir(dir, { recursive: true });
for (const item of placeholders) {
  await writeFile(path.join(dir, `${item.slug}.svg`), svg(item));
  console.log(`placeholders/${item.slug}.svg`);
}

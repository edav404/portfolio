import { SiteShell } from "@/components/shell/site-shell";
import "@/app/styles/site.css";

// Páginas públicas ES: cabecera, contenido y pie.
export default function SiteLayout({ children }: LayoutProps<"/">) {
  return <SiteShell locale="es">{children}</SiteShell>;
}

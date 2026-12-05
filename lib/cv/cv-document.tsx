import "server-only";
import { Document, Font, Link, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import { cvCopy } from "@/content/cv";
import { education, experience } from "@/content/experience";
import { people } from "@/content/people";
import { profile, skillGroups, skills } from "@/content/profile";
import { projects, projectTitle } from "@/content/projects";
import type { Locale, YearMonth } from "@/content/types";

// Sin división silábica: evita cortes como "Dávi-la".
Font.registerHyphenationCallback((word) => [word]);

const ACCENT = "#1F4FC1"; // Azul XP sobrio
const INK = "#1B1F27";
const MUTED = "#5B6372";
const LINE = "#D9DEE7";

const styles = StyleSheet.create({
  page: { fontFamily: "Helvetica", fontSize: 9, color: INK, lineHeight: 1.4, paddingVertical: 34, paddingHorizontal: 40 },
  name: { fontFamily: "Helvetica-Bold", fontSize: 20, color: INK, lineHeight: 1.15 },
  headline: { fontSize: 10.5, color: ACCENT, marginTop: 4, fontFamily: "Helvetica-Bold" },
  tagline: { fontSize: 9, color: MUTED, marginTop: 6 },
  sectionTitle: { fontFamily: "Helvetica-Bold", fontSize: 8.5, color: ACCENT, letterSpacing: 1.2, textTransform: "uppercase", marginTop: 16, marginBottom: 6, paddingBottom: 3, borderBottom: `1pt solid ${LINE}` },
  small: { fontSize: 8.5, color: MUTED },
  link: { fontSize: 8.5, color: INK, textDecoration: "none" },
  job: { marginBottom: 9 },
  jobHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "baseline" },
  jobRole: { fontFamily: "Helvetica-Bold", fontSize: 9.5 },
  jobOrg: { fontSize: 9, color: ACCENT, fontFamily: "Helvetica-Bold" },
  jobDates: { fontSize: 8, color: MUTED },
  bullet: { flexDirection: "row", marginTop: 2 },
  bulletDot: { width: 8, color: ACCENT },
  bulletText: { flex: 1 },
  project: { marginBottom: 6 },
  projectTitle: { fontFamily: "Helvetica-Bold", fontSize: 9 },
});

const copy = Object.fromEntries(
  (["es", "en"] as const).map((l) => [l, Object.fromEntries(Object.entries(cvCopy).map(([k, v]) => [k, (v as Record<Locale, unknown>)[l]]))]),
) as unknown as Record<Locale, { [K in keyof typeof cvCopy]: (typeof cvCopy)[K]["es"] }>;

const months = {
  es: ["ene.", "feb.", "mar.", "abr.", "may.", "jun.", "jul.", "ago.", "sep.", "oct.", "nov.", "dic."],
  en: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
};

function formatDate(value: YearMonth, locale: Locale) {
  const [year, month] = String(value).split("-");
  return month ? `${months[locale][Number(month) - 1]} ${year}` : year;
}

/** "YYYY-MM" del mes actual (en build). */
function currentMonth() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

function range(start: YearMonth, end: YearMonth | null, locale: Locale) {
  const from = formatDate(start, locale);
  const to = end ? formatDate(end, locale) : copy[locale].present;
  const text = from === to ? from : `${from} – ${to}`;
  // Fecha de fin futura (p. ej. una práctica que aún no termina): se marca "en curso".
  // Al reconstruir tras esa fecha, la marca desaparece sola.
  return end && String(end).padEnd(7, "-12") > currentMonth() ? `${text} (${copy[locale].ongoing})` : text;
}

function Bullet({ children }: { children: string }) {
  return <View style={styles.bullet}><Text style={styles.bulletDot}>•</Text><Text style={styles.bulletText}>{children}</Text></View>;
}

export function CvDocument({ locale, siteUrl }: { locale: Locale; siteUrl: string }) {
  const c = copy[locale];
  const selected = projects.filter((project) => project.kind !== "client" || project.featured).slice(0, 6);
  const contact = profile.contact;

  return (
    <Document title={`${profile.fullName} — CV (${locale.toUpperCase()})`} author={profile.fullName} subject={profile.headline[locale]} language={locale} creator="edav.com.co">
      <Page size="A4" style={styles.page}>
        <Text style={styles.name}>{profile.fullName}</Text>
        <Text style={styles.headline}>{profile.headline[locale]}</Text>
        <Text style={styles.small}>{profile.location[locale]}</Text>
        <Text style={[styles.small, { marginTop: 3 }]}>
          {c.email}: <Link style={styles.link} src={`mailto:${contact.email}`}>{contact.email}</Link>
          {"  |  "}{c.web}: <Link style={styles.link} src={siteUrl}>{siteUrl.replace(/^https?:\/\//, "")}</Link>
          {"  |  "}GitHub: <Link style={styles.link} src={contact.github}>{contact.github.replace(/^https?:\/\//, "")}</Link>
          {"  |  "}LinkedIn: <Link style={styles.link} src={contact.linkedin}>{contact.linkedin.replace(/^https?:\/\/(www\.)?/, "")}</Link>
        </Text>

        <Text style={styles.sectionTitle}>{c.profile}</Text>
        <Text>{profile.tagline[locale]} {profile.bio[locale][2]}</Text>

        <Text style={styles.sectionTitle}>{c.experience}</Text>
        {experience.filter((job) => job.inCv).map((job) => (
          <View key={job.id} style={styles.job} wrap={false}>
            <View style={styles.jobHead}>
              <Text style={styles.jobRole}>{job.role[locale]}</Text>
              <Text style={styles.jobDates}>{range(job.start, job.end, locale)}</Text>
            </View>
            <Text style={styles.jobOrg}>{job.organization} <Text style={{ color: MUTED, fontFamily: "Helvetica" }}>· {job.location[locale]}</Text></Text>
            {(job.cvHighlights ?? [0, 1, 2]).map((index) => job.highlights[locale][index]).filter(Boolean).map((item) => <Bullet key={item}>{item}</Bullet>)}
          </View>
        ))}

        <Text style={styles.sectionTitle}>{c.projects}</Text>
        {selected.map((project) => {
          const others = (project.credits ?? []).filter((credit) => credit.person !== "edav" && !credit.minor).map((credit) => people[credit.person].name);
          const credit = project.ownership === "collaboration"
            ? ` · ${c.by} ${others.join(", ")} (${c.contributor})`
            : others.length ? ` · ${c.credits} ${others.join(", ")}` : "";
          return (
            <View key={project.slug} style={styles.project} wrap={false}>
              <Text style={styles.projectTitle}>
                {projectTitle(project, locale)}
                <Text style={{ fontFamily: "Helvetica", color: MUTED }}> · {project.category[locale]}{credit}</Text>
              </Text>
              <Text>{project.summary[locale]}</Text>
              <Text style={styles.small}>{project.technologies.slice(0, 6).join(" · ")}</Text>
            </View>
          );
        })}

        <Text style={styles.sectionTitle}>{c.skills}</Text>
        {skillGroups.map((group) => (
          <Text key={group.id} style={{ marginBottom: 2 }}>
            <Text style={{ fontFamily: "Helvetica-Bold" }}>{group.label[locale]}: </Text>{skills[group.id].join(", ")}
          </Text>
        ))}

        <View wrap={false}>
          <Text style={styles.sectionTitle}>{c.education}</Text>
          {education.map((entry) => (
            <Text key={entry.id} style={{ marginBottom: 3 }}>
              <Text style={{ fontFamily: "Helvetica-Bold" }}>{entry.title[locale]}</Text> · {entry.institution} · {entry.status === "in-progress" ? `${c.inProgress} · ${entry.detail[locale]}` : entry.detail[locale]}
            </Text>
          ))}
        </View>

        <View wrap={false}>
          <Text style={styles.sectionTitle}>{c.languages}</Text>
          <Text>{c.langs.join("  |  ")}</Text>
        </View>

        <Text style={[styles.small, { marginTop: 10, fontSize: 7 }]}>{c.footer}</Text>
      </Page>
    </Document>
  );
}

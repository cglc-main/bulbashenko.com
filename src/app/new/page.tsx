import type { Metadata } from "next";
import { getSiteData } from "@/lib/site-data";
import { TypewriterSite } from "@/components/typewriter/TypewriterSite";
import type { TwData, TwLink } from "@/components/typewriter/types";
import type { CVEntryData, ProfileData, SiteData } from "@/types";

// The typewriter redesign, still in progress. Served at new.bulbashenko.com (src/proxy.ts rewrites its "/" here) and
// kept out of search engines until it replaces the current design.

export const metadata: Metadata = {
  title: { absolute: "Aleksandr Albekov" },
  description: "A skeleton types the site on a typewriter.",
  robots: { index: false, follow: false },
};

// Rendered per request: the Docker image is built without database access.
export const dynamic = "force-dynamic";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MONTHS_LONG = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

// Dates come as "YYYY-MM-DD" (posts) or ISO timestamps (media). Formatted here, so server and browser agree.
function day(iso: string, long = false): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  if (!m) return iso;
  const month = (long ? MONTHS_LONG : MONTHS)[Number(m[2]) - 1];
  return month ? `${Number(m[3])} ${month} ${m[1]}` : iso;
}

function size(bytes: number): string {
  const units = ["B", "KB", "MB", "GB", "TB"];
  let v = bytes;
  let i = 0;
  while (v >= 1000 && i < units.length - 1) {
    v /= 1000;
    i++;
  }
  return `${i === 0 || v >= 100 ? Math.round(v) : v.toFixed(1)} ${units[i]}`;
}

function links(p: ProfileData): TwLink[] {
  const out: TwLink[] = [];
  const add = (label: string, v: string | null | undefined, href: (v: string) => string, text: (v: string) => string) => {
    const raw = v?.trim();
    if (raw) out.push({ label, href: raw.startsWith("http") ? raw : href(raw.replace(/^@/, "")), text: text(raw) });
  };
  const bare = (v: string) => v.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");
  add("telegram", p.telegram, (v) => `https://t.me/${v}`, (v) => (v.startsWith("http") ? bare(v) : `@${v.replace(/^@/, "")}`));
  add("github", p.github, (v) => `https://github.com/${v}`, (v) => (v.startsWith("http") ? bare(v) : `github.com/${v}`));
  add("linkedin", p.linkedin, (v) => `https://www.linkedin.com/in/${v}`, (v) => (v.startsWith("http") ? bare(v) : `linkedin.com/in/${v}`));
  return out;
}

const span = (start?: string | null, end?: string | null) =>
  [start, end].every((x) => !x) ? "" : `${start || "?"} to ${end || "present"}`;

// The CV sheet: work, education and certificates from the CV entries, then the skill groups of the profile.
function cvRows(entries: CVEntryData[], p: ProfileData): TwData["cv"] {
  const rows: TwData["cv"] = [];
  const group = (dt: string, type: CVEntryData["type"], lines: (e: CVEntryData) => (string | null | undefined)[]) => {
    const list = entries.filter((e) => e.type === type);
    if (list.length === 0) return;
    rows.push({ dt, dd: list.flatMap((e) => lines(e).filter((x): x is string => !!x)) });
  };
  group("Work", "experience", (e) => [e.company, [e.role, span(e.start, e.end)].filter(Boolean).join(", "), e.desc]);
  group("Education", "education", (e) => [e.institution, [e.degree, span(e.start, e.end)].filter(Boolean).join(", "), e.desc]);
  group("Certificates", "certification", (e) => [[e.name, e.issuer].filter(Boolean).join(", "), e.date]);
  for (const s of p.skills ?? []) if (s.cat && s.items?.length) rows.push({ dt: s.cat, dd: [s.items.join(", ")] });
  return rows;
}

function toTypewriter(d: SiteData): TwData {
  const p = d.profile;
  const bio = [p.titleEn, p.location].filter(Boolean).join(" in ");
  return {
    name: p.name,
    lead: [bio && `${bio}.`, p.bioEn].filter(Boolean).join(" "),
    email: p.email?.trim() || null,
    links: links(p),
    posts: d.posts.map((x) => ({
      id: x.id,
      title: x.title,
      iso: x.date,
      date: day(x.date),
      longDate: day(x.date, true),
      topic: x.tags[0] ?? "",
      tags: x.tags,
      content: x.content,
    })),
    projects: d.projects.map((x) => ({
      id: x.id,
      name: x.name,
      desc: x.desc ?? "",
      stack: x.stack,
      links: [
        ...(x.url ? [{ label: "site", href: x.url }] : []),
        ...(x.github ? [{ label: "source", href: x.github }] : []),
      ],
    })),
    cv: cvRows(d.cvEntries, p),
    gallery: d.gallery.map((m) => ({
      id: m.id,
      kind: m.kind === "VIDEO" ? "video" : "image",
      src: m.url,
      thumb: m.thumb,
      large: m.large,
      caption: m.caption || m.name.replace(/\.[^.]+$/, ""),
    })),
    files: d.files.map((m) => ({
      id: m.id,
      name: m.name.replace(/\.[^.]+$/, ""),
      ext: /\.([^.]+)$/.exec(m.name)?.[1] ?? "",
      folder: m.path.split("/").slice(1, -1).join(" / "),
      caption: m.caption ?? "",
      size: size(m.size),
      date: day(m.modifiedAt),
      longDate: day(m.modifiedAt, true),
      href: m.downloadUrl,
    })),
  };
}

export default async function NewHomePage() {
  const data = await getSiteData();
  return <TypewriterSite data={toTypewriter(data)} />;
}

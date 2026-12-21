import { cache } from "react";
import type { Metadata } from "next";
import { prisma } from "@/lib/db";
import { getSiteData } from "@/lib/site-data";
import { PublicSite } from "@/components/public/PublicSite";
import type { ProfileData, SkillCategory } from "@/types";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://bulbashenko.com";

const getProfileForMeta = cache(async () => {
  try {
    return await prisma.profile.findFirst();
  } catch {
    return null;
  }
});

export async function generateMetadata(): Promise<Metadata> {
  const profile = await getProfileForMeta();
  const name = profile?.name ?? "Aleksandr Albekov";
  const description = profile?.bioEn ?? "Linux systems, containers, pipelines. Building infrastructure that doesn't wake me at 3am.";
  const pageTitle = `${name} — Personal Site About Networks`;

  return {
    title: pageTitle,
    description,
    openGraph: {
      title: pageTitle,
      description,
      url: siteUrl,
      type: "profile",
    },
    twitter: {
      card: "summary_large_image",
      title: pageTitle,
      description,
    },
    alternates: { canonical: siteUrl },
  };
}

// Rendered per request: the Docker image is built without database access.
export const dynamic = "force-dynamic";

function buildJsonLd(profile: ProfileData) {
  const social = [profile.github, profile.linkedin, profile.telegram]
    .filter(Boolean)
    .map((s) => (s!.startsWith("http") ? s! : `https://${s}`));

  const skills = (profile.skills as SkillCategory[]).flatMap((c) => c.items);

  const person = {
    "@type": "Person",
    "@id": `${siteUrl}/#person`,
    name: profile.name,
    alternateName: ["Александр Албеков", "Albekov", "bulbashenko"],
    url: siteUrl,
    jobTitle: profile.titleEn,
    description: profile.bioEn,
    ...(profile.birthday && { birthDate: profile.birthday }),
    ...(profile.photo && { image: { "@type": "ImageObject", url: new URL(profile.photo, siteUrl).toString() } }),
    ...(profile.email && { email: profile.email }),
    ...(social.length > 0 && { sameAs: [siteUrl, ...social] }),
    ...(profile.location && {
      address: { "@type": "PostalAddress", addressCountry: "SK", addressLocality: profile.location },
    }),
    ...(skills.length > 0 && { knowsAbout: skills }),
  };

  const website = {
    "@type": "WebSite",
    "@id": `${siteUrl}/#website`,
    url: siteUrl,
    name: profile.name,
    description: profile.bioEn,
    author: { "@id": `${siteUrl}/#person` },
    inLanguage: ["en", "ru", "sk"],
    potentialAction: {
      "@type": "SearchAction",
      target: { "@type": "EntryPoint", urlTemplate: `${siteUrl}/?q={search_term_string}` },
      "query-input": "required name=search_term_string",
    },
  };

  return {
    "@context": "https://schema.org",
    "@graph": [person, website],
  };
}

export default async function HomePage() {
  const data = await getSiteData();
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(buildJsonLd(data.profile)) }}
      />
      <PublicSite data={data} />
    </>
  );
}

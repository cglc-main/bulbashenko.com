import { prisma } from "@/lib/db";
import { MEDIA_ORDER, photoUrl, toMediaData } from "@/lib/media";
import { syncMediaQuietly } from "@/lib/media-sync";
import { isNextcloudConfigured } from "@/lib/nextcloud";
import type { SiteData, ProfileData, SkillCategory } from "@/types";

// Everything a public page shows, read per request. Both designs use it: the current one (/) and the typewriter
// (/new, served on new.bulbashenko.com).

type DbPost = Awaited<ReturnType<typeof prisma.post.findMany>>[number];
type DbProject = Awaited<ReturnType<typeof prisma.project.findMany>>[number];
type DbCVEntry = Awaited<ReturnType<typeof prisma.cVEntry.findMany>>[number];

export async function getSiteData(): Promise<SiteData> {
  try {
    await syncMediaQuietly();
    const [profile, posts, projects, media, cvEntries] = await Promise.all([
      prisma.profile.findFirst({ include: { photoMedia: true } }),
      prisma.post.findMany({ where: { published: true }, orderBy: { date: "desc" } }),
      prisma.project.findMany({ orderBy: { order: "asc" } }),
      // Without Nextcloud nothing can be served (see /api/media).
      isNextcloudConfigured() ? prisma.mediaItem.findMany({ where: { hidden: false }, orderBy: MEDIA_ORDER }) : [],
      prisma.cVEntry.findMany({ orderBy: { order: "asc" } }),
    ]);

    const defaultProfile: ProfileData = {
      id: 1,
      name: "Aleksandr Albekov",
      birthday: "2004-07-13",
      location: "Slovakia",
      titleEn: "DevOps Engineer",
      titleRu: "DevOps инженер",
      titleSk: "DevOps inžinier",
      bioEn: "Linux systems, containers, pipelines. Building infrastructure that doesn't wake me at 3am.",
      bioRu: "Linux системы, контейнеры, пайплайны. Строю инфраструктуру, которая не разбудит меня в 3 ночи.",
      bioSk: "Linux systémy, kontajnery, pipeline. Budujem infraštruktúru, ktorá ma nezobudí o 3 ráno.",
      photo: null,
      email: "",
      github: "",
      telegram: "",
      linkedin: "",
      skills: [
        { cat: "Systems & DevOps", items: ["Linux (Ubuntu, Debian, RHEL)", "Docker", "Kubernetes (K8s)", "Jenkins", "GitLab CI", "Git / GitHub"] },
        { cat: "Programming", items: ["Python", "TypeScript / JavaScript", "Bash"] },
        { cat: "Infrastructure & Cloud", items: ["Network Configuration", "VPN (NetBird)", "Vercel", "Coolify"] },
        { cat: "Databases", items: ["SQL", "NoSQL"] },
      ],
    };

    const profileData: ProfileData = profile
      ? {
          id: profile.id,
          name: profile.name,
          birthday: profile.birthday,
          location: profile.location,
          titleEn: profile.titleEn,
          titleRu: profile.titleRu,
          titleSk: profile.titleSk,
          bioEn: profile.bioEn,
          bioRu: profile.bioRu,
          bioSk: profile.bioSk,
          photo: isNextcloudConfigured() ? photoUrl(profile.photoMedia) : null,
          email: profile.email,
          github: profile.github,
          telegram: profile.telegram,
          linkedin: profile.linkedin,
          skills: (profile.skills as unknown as SkillCategory[]) || defaultProfile.skills,
        }
      : defaultProfile;

    return {
      profile: profileData,
      posts: posts.map((p: DbPost) => ({
        id: p.id,
        title: p.title,
        titleRu: p.titleRu,
        titleSk: p.titleSk,
        content: p.content,
        contentRu: p.contentRu,
        contentSk: p.contentSk,
        date: p.date,
        tags: p.tags,
        published: p.published,
        createdAt: p.createdAt.toISOString(),
        updatedAt: p.updatedAt.toISOString(),
      })),
      projects: projects.map((p: DbProject) => ({
        id: p.id,
        name: p.name,
        nameRu: p.nameRu,
        nameSk: p.nameSk,
        desc: p.desc,
        descRu: p.descRu,
        descSk: p.descSk,
        stack: p.stack,
        github: p.github,
        url: p.url,
        order: p.order,
      })),
      gallery: media.filter((m) => m.section === "GALLERY").map(toMediaData),
      files: media.filter((m) => m.section === "FILES").map(toMediaData),
      cvEntries: cvEntries.map((e: DbCVEntry) => ({
        id: e.id,
        type: e.type as "experience" | "education" | "certification",
        role: e.role,
        company: e.company,
        degree: e.degree,
        institution: e.institution,
        name: e.name,
        issuer: e.issuer,
        start: e.start,
        end: e.end,
        desc: e.desc,
        date: e.date,
        order: e.order,
      })),
    };
  } catch {
    // If DB is not available (e.g. first run), return defaults
    return {
      profile: {
        id: 1,
        name: "Aleksandr Albekov",
        birthday: "2004-07-13",
        location: "Slovakia",
        titleEn: "DevOps Engineer",
        titleRu: "DevOps инженер",
        titleSk: "DevOps inžinier",
        bioEn: "Linux systems, containers, pipelines.",
        bioRu: "Linux системы, контейнеры, пайплайны.",
        bioSk: "Linux systémy, kontajnery, pipeline.",
        photo: null,
        email: "",
        github: "",
        telegram: "",
        linkedin: "",
        skills: [],
      },
      posts: [],
      projects: [],
      gallery: [],
      files: [],
      cvEntries: [],
    };
  }
}

// What the typewriter design shows, prepared on the server (src/app/new/page.tsx) from the site's data.

export interface TwLink {
  label: string;
  href: string;
  text?: string;
}

export interface TwPost {
  id: string;
  title: string;
  /** YYYY-MM-DD, for sorting. */
  iso: string;
  date: string;
  longDate: string;
  /** The first tag: the list sorts by it. */
  topic: string;
  tags: string[];
  /** Markdown. */
  content: string;
}

export interface TwProject {
  id: string;
  name: string;
  desc: string;
  stack: string[];
  links: TwLink[];
}

export interface TwPicture {
  id: string;
  kind: "image" | "video";
  src: string;
  thumb: string | null;
  large: string | null;
  caption: string;
}

export interface TwFile {
  id: string;
  name: string;
  ext: string;
  folder: string;
  caption: string;
  size: string;
  date: string;
  longDate: string;
  href: string;
}

export interface TwData {
  name: string;
  lead: string;
  email: string | null;
  links: TwLink[];
  posts: TwPost[];
  projects: TwProject[];
  cv: { dt: string; dd: string[] }[];
  gallery: TwPicture[];
  files: TwFile[];
}

"use client";

import "@fontsource/ibm-plex-mono/600.css";
import "@fontsource/ibm-plex-mono/700.css";
import "@fontsource/jersey-10";
import "./typewriter.css";
import { useCallback, useEffect, useMemo, useRef, useState, type SyntheticEvent } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeSanitize from "rehype-sanitize";
import { cvPdf } from "./cv-pdf";
import { Picture } from "./Picture";
import { PALS, PAL_NAMES, type PalName } from "./palettes";
import type { TwData } from "./types";

// The typewriter design (new.bulbashenko.com): a skeleton drawn with characters types each section of the site on a
// sheet of paper. The markup and styles come from the design canvas "Скелет за машинкой: редизайн читаемости" (the
// reading edition: one size of text, long sections are one roll of paper that scrolls line by line); ./typist.js draws
// the scene and moves the paper. Every button goes through the skeleton's finger: what it does happens at the touch
// (m.press), and opening a section types a new sheet (m.go) before React renders it.

/* eslint-disable @typescript-eslint/no-explicit-any -- the engine is plain JS */
type Engine = any;

const PARTS = ["home", "blog", "projects", "cv", "gallery", "files", "contact"] as const;
type Sec = (typeof PARTS)[number] | "settings" | "login";
const NOTE = "Tear off a strip to copy my email.";
const SORTS = {
  date: ["by date", "newest first", "oldest first"],
  title: ["by title", "a to z", "z to a"],
  topic: ["by topic", "topics a to z", "topics z to a"],
} as const;
type SortBy = keyof typeof SORTS;
/** Pictures on one gallery sheet. */
const PER_SHEET = 2;
const STORE = "typewriter:settings";
/** The detail the drawing starts at, as an index into the engine's sizes, until somebody moves the slider: fine dots. */
const FINE = 5;
/** The note once every strip is gone. On a phone the bar under the sheet then offers to type it again. */
const SPENT = "copied. no strips left: type the page again";

/** Where a dancer on the login sheet stands: which half, how high, and where in it. */
interface Spot {
  level: "hi" | "lo";
  half: React.CSSProperties;
  spot: React.CSSProperties;
}
// The two dancers on the login sheet: each gets half of the free paper, and a new place in it every time the sheet is
// typed. One always stands higher than the other, and they are never turned.
const spots = (): Spot[] => {
  const swap = Math.random() < 0.5, high = Math.random() < 0.5 ? 0 : 1;
  return [0, 1].map((i) => {
    const x = Math.round(Math.random() * 100), y = Math.round((i === high ? 0 : 82) + Math.random() * 18);
    return { level: i === high ? "hi" : "lo", half: { left: `${(i === 1) !== swap ? 50 : 0}%` }, spot: { left: `${x}%`, top: `${y}%`, transform: `translate(-${x}%,-${y}%)` } };
  });
};
// Fixed until the login sheet is first typed, so the server's HTML and the first render agree.
const SPOTS0: Spot[] = [
  { level: "hi", half: { left: "0%" }, spot: { left: "30%", top: "8%", transform: "translate(-30%,-8%)" } },
  { level: "lo", half: { left: "50%" }, spot: { left: "60%", top: "90%", transform: "translate(-60%,-90%)" } },
];
/** The dancers: a small one drawn in big pixels, and a big one. Each a WebP with the GIF as the fallback, and a still frame for reduced motion. */
const DANCERS = [{ name: "dance-1", low: true }, { name: "dance-2", low: false }];
/** The 88×31 buttons under the greeting, from the canvas. GitHub goes where the profile's own GitHub link goes. */
const BADGES: { file: string; alt: string; href?: string; github?: true }[] = [
  { file: "gnu-linux", alt: "Made on GNU/Linux", href: "https://www.gnu.org/" },
  { file: "github", alt: "GitHub", href: "https://github.com/bulbashenko", github: true },
  { file: "privacy", alt: "Internet Privacy Now!" },
  { file: "dark-mode", alt: "Made for Dark Mode!" },
  { file: "piracy", alt: "Piracy Now!" },
];

interface State {
  sec: Sec;
  page: number;
  pages: number;
  pal: PalName | null;
  sheet: "dark" | "light" | null;
  from: Sec;
  saved: boolean;
  note: string;
  torn: number[];
  photos: boolean;
  sound: boolean;
  post: string | null;
  by: SortBy;
  back: boolean;
  file: number | null;
  stuck: number | null;
  /** null: the engine's own detail (FINE). */
  step: number | null;
  thumb: number | null;
  /** Whether the roll goes on below what shows: none, more, or the end is showing. */
  more: "none" | "more" | "end";
  toys: Spot[];
}

const INITIAL: State = {
  sec: "home", page: 0, pages: 1, pal: null, sheet: null, from: "home", saved: false, note: NOTE, torn: [], photos: false,
  sound: false, post: null, by: "date", back: false, file: null, stuck: null, step: null, thumb: null,
  more: "none", toys: SPOTS0,
};

type Ev = SyntheticEvent | null;
/** The engine's character sizes (they change only between a narrow and a wide screen). */
interface Grain {
  list: { css: number; big: number }[];
  own: number;
}

export function TypewriterSite({ data }: { data: TwData }) {
  const [s, setS] = useState<State>(INITIAL);
  const set = useCallback((p: Partial<State> | ((q: State) => Partial<State>)) => setS((q) => ({ ...q, ...(typeof p === "function" ? p(q) : p) })), []);
  // The engine's callbacks run long after a render: they read the state through this.
  const sRef = useRef(s);
  const mRef = useRef<Engine>(null);
  const goal = useRef<string | null>(null);
  const seen = useRef("");
  // No WebGL2: the scene cannot be drawn, so the HTML keys get a look of their own (typewriter.css, data-flat).
  const [flat, setFlat] = useState(false);
  const [grain, setGrain] = useState<Grain>({ list: [{ css: 8, big: 1 }], own: 0 });
  // What the engine drives: the scene, the sheet and the keys.
  const rootRef = useRef<HTMLDivElement>(null);
  const backRef = useRef<HTMLDivElement>(null);
  const frontRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<HTMLElement>(null);
  const tapeRef = useRef<HTMLDivElement>(null);
  const inkRef = useRef<HTMLDivElement>(null);
  const ghostsRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const faceRef = useRef<HTMLElement>(null);
  const flyRef = useRef<HTMLDivElement>(null);
  const airRef = useRef<HTMLDivElement>(null);
  const gearRef = useRef<HTMLButtonElement>(null);

  const pal: PalName = s.pal ?? "x-ray";
  const c = PALS[pal];
  const light = s.sheet === "dark" ? false : s.sheet === "light" ? true : !!c.bright;
  const t = light ? c.light : c.dark;

  const look = useCallback(() => {
    const st = sRef.current, cc = PALS[st.pal ?? "x-ray"], lt = st.sheet === "dark" ? false : st.sheet === "light" ? true : !!cc.bright, tt = lt ? cc.light : cc.dark;
    return {
      set: "blocks", feed: "roll", sound: st.sound, step: st.step, light: lt, lit: st.sec === "login" ? 8 : (PARTS as readonly string[]).indexOf(st.sec), held: [],
      colours: { ink: tt.ink, hot: tt.red, neg: !lt, bg: cc.wall, pal: [cc.ink, cc.ink, cc.top, cc.top], glow: cc.glow, fill: [...cc.fill.slice(0, 6), tt.paper, ...cc.fill.slice(7), tt.bar] },
    };
  }, []);

  // Settings the visitor chose are kept on this device (read once the engine is loaded: the first render matches the server's).
  const loaded = useRef(false);
  useEffect(() => {
    if (!loaded.current) return;
    try {
      localStorage.setItem(STORE, JSON.stringify({ pal: s.pal, sheet: s.sheet, sound: s.sound, thumb: s.step }));
    } catch {}
  }, [s.pal, s.sheet, s.sound, s.step]);

  useEffect(() => {
    let alive = true;
    const measure = () => {
      const m = mRef.current;
      if (!m?.L) return;
      const { list, own } = m.sizes();
      const g: Grain = { list: list.map((x: Grain["list"][number]) => ({ css: x.css, big: x.big })), own };
      setGrain((q) => (JSON.stringify(q) === JSON.stringify(g) ? q : g));
    };
    const ro = new ResizeObserver(measure);
    // A picture in a post that loads after the roll was measured makes it longer: measure it again.
    // (load does not bubble, so it is caught on the way down.)
    const view = viewRef.current;
    const loadedPicture = (e: Event) => {
      if (e.target instanceof HTMLImageElement) mRef.current?.refresh();
    };
    view?.addEventListener("load", loadedPicture, true);
    // The engine did not load or start: drop the loading bar at once and show the plain keys, instead of waiting for
    // the CSS fallbacks.
    const giveUp = () => {
      if (!alive) return;
      setFlat(true);
      rootRef.current?.setAttribute("data-ready", "");
    };
    import("./typist.js").then(() => {
      const T = (window as any).Typist;
      if (!alive) return;
      if (!T) return giveUp();
      try {
        const v = JSON.parse(localStorage.getItem(STORE) || "{}");
        const p: Partial<State> = {};
        if (PAL_NAMES.includes(v.pal)) p.pal = v.pal;
        if (v.sheet === "dark" || v.sheet === "light") p.sheet = v.sheet;
        if (typeof v.sound === "boolean") p.sound = v.sound;
        if (Number.isInteger(v.thumb) || v.thumb === null) p.thumb = p.step = v.thumb;
        sRef.current = { ...sRef.current, ...p };
        set(p);
      } catch {}
      loaded.current = true;
      if (!T.ok) setFlat(true);
      try {
        mRef.current = T.mount({
          ...look(),
          section: sRef.current.sec,
          doc: sRef.current.post,
          onMore: (more: State["more"]) => {
            if (alive && more !== sRef.current.more) set({ more });
          },
          root: rootRef.current, view: viewRef.current, tape: tapeRef.current, ink: inkRef.current, ghosts: ghostsRef.current,
          canvas: canvasRef.current, face: faceRef.current, fly: flyRef.current, air: airRef.current, gear: gearRef.current,
          rigs: [backRef.current, frontRef.current],
        });
      } catch (err) {
        console.error(err);
        return giveUp();
      }
      seen.current = JSON.stringify(look());
      measure();
      if (rootRef.current) ro.observe(rootRef.current);
    }, giveUp);
    return () => {
      alive = false;
      ro.disconnect();
      view?.removeEventListener("load", loadedPicture, true);
      mRef.current?.destroy();
      mRef.current = null;
    };
  }, [look, set]);

  // After every render: the engine learns new colours and settings, and measures the new sheet. A new section or post
  // takes the focus to its heading, unless the visitor is somewhere else already.
  const was = useRef({ sec: s.sec, post: s.post });
  useEffect(() => {
    sRef.current = s;
    if (mRef.current && (was.current.sec !== s.sec || was.current.post !== s.post)) {
      const h = inkRef.current?.querySelector<HTMLElement>(".run h1"), a = document.activeElement;
      if (h && (!a || a === document.body)) h.focus({ preventScroll: true });
    }
    was.current = { sec: s.sec, post: s.post };
    const m = mRef.current, l = look(), k = JSON.stringify(l);
    if (m) {
      if (k !== seen.current) m.set(l);
      m.refresh();
    }
    seen.current = k;
  });

  const touch = (e: Ev, fire: () => void, o?: any) => {
    const ct = e?.currentTarget as HTMLElement | undefined, tg = e?.target as HTMLElement | undefined;
    const el = ct?.closest ? ct : tg?.closest ? tg.closest("button,a") : null;
    const m = mRef.current;
    if (m && el) m.press(el, fire, o);
    else {
      fire();
      o?.fin?.();
    }
  };

  const go = (e: Ev, id: Sec, page = 0, post: string | null = null, torn = false, again = false) => {
    const q = sRef.current, g = [id, page, post].join();
    if (!again && (g === [q.sec, q.page, q.post].join() ? !goal.current : g === goal.current)) return;
    goal.current = g;
    const M = mRef.current;
    touch(e, () => {
      goal.current = null;
      M?.go(id, page, post, torn, again);
      set((x) => ({ sec: id, page, post, toys: id === "login" ? spots() : x.toys, file: null, stuck: null, torn: [], note: NOTE, saved: false, from: x.sec === "settings" || x.sec === id ? x.from : x.sec }));
    }, { nav: true, grab: torn && M ? M.rip : null, noise: id === "settings" ? "cog" : again ? "bar" : null });
    if (id === "settings" && M) M.grind = 10;
  };

  const sorted = useMemo(() => {
    const k = s.by === "date" ? (p: TwData["posts"][number]) => p.iso : s.by === "title" ? (p: TwData["posts"][number]) => p.title.toLowerCase() : (p: TwData["posts"][number]) => p.topic;
    const way = (s.by === "date" ? -1 : 1) * (s.back ? -1 : 1);
    return [...data.posts].sort((a, b) => (k(a) < k(b) ? -way : k(a) > k(b) ? way : a.iso < b.iso ? 1 : -1));
  }, [data.posts, s.by, s.back]);

  const sort = (e: Ev, by: SortBy) => {
    const M = mRef.current, list = inkRef.current?.querySelector(".strips");
    touch(e, () => {
      if (M && list) M.hold_(list);
      set((q) => ({ by, back: q.by === by ? !q.back : false }));
    }, { then: M && M.shuffle, fin: () => M && M.unflip() });
  };

  const card = (n: number) => inkRef.current?.querySelector(`[data-card="${n}"]`);
  const pickFile = (e: Ev, i: number) => {
    const q = sRef.current;
    if (q.stuck === i && q.file === i) return;
    const M = mRef.current;
    touch(e, () => set({ file: i }), {
      fin: () => set({ file: i, stuck: i }),
      then: function* (Rr: any) {
        const old = sRef.current.stuck;
        if (old !== null) yield* M.pluck(Rr, card(old), () => set({ stuck: null }));
        const spot = inkRef.current?.querySelector(".spot");
        if (spot) yield* M.stick(Rr, () => card(i), spot, () => set({ stuck: i }));
      },
    });
  };
  const unstick = (e: Ev) => {
    const M = mRef.current, done = () => set({ file: null, stuck: null });
    touch(e, () => {}, { fin: done, then: function* (Rr: any) { yield* M.pluck(Rr, card(sRef.current.stuck!), done); } });
  };

  // A torn strip stays torn. New ones come only with a new sheet.
  const tear = async (i: number) => {
    const torn = [...sRef.current.torn, i];
    const left = [...(inkRef.current?.querySelectorAll<HTMLElement>(".stubs button") ?? [])].filter((b, n) => b.offsetWidth && !torn.includes(n)).length;
    set({ torn, note: "tearing..." });
    let note = `copied ${data.email}`;
    try {
      await navigator.clipboard.writeText(data.email ?? "");
    } catch {
      note = "the browser blocked copying. select the address above.";
    }
    // Read the live state: the copy can finish before the ref has seen this tear. A new sheet in between drops the note.
    set((x) => (x.torn.includes(i) ? { note: left || !note.startsWith("copied") ? note : SPENT } : {}));
  };

  // The PDF is made from the words on the sheet, so it can never fall behind them.
  const saveCv = () => {
    const D = inkRef.current?.querySelectorAll("dt") ?? [];
    const rows: [string, string[]][] = [...D].map((x) => [x.textContent?.trim() ?? "", [...(x.nextElementSibling?.querySelectorAll("span") ?? [])].map((y) => y.textContent?.trim() ?? "")]);
    const contacts: [string, string][] = [
      ...(data.email ? [[data.email, `mailto:${data.email}`] as [string, string]] : []),
      ...data.links.map((l) => [l.text ?? l.href, l.href] as [string, string]),
      ["bulbashenko.com", "https://bulbashenko.com"],
    ];
    const u = URL.createObjectURL(new Blob([cvPdf(data.name, data.lead, rows, contacts)], { type: "application/pdf" }));
    const a = document.createElement("a");
    a.href = u;
    a.download = `${data.name.replace(/\s+/g, "-")}-CV.pdf`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(u), 20000);
    set({ saved: true });
  };

  const moveFine = (e: React.FormEvent<HTMLInputElement>) => {
    const el = e.currentTarget, step = +el.value - grain.own;
    if (step === sRef.current.thumb) return;
    set({ thumb: step });
    const apply = () => set({ step });
    if (mRef.current) mRef.current.slide(el, apply);
    else apply();
  };

  // How fine the drawing is. 0 is the size it was drawn for, +1 is one size smaller. Until somebody moves the slider it
  // is the sixth size, fine dots.
  const fine = (() => {
    const { list, own } = grain;
    const top = list.length - 1, to = (v: number | null) => Math.max(0, Math.min(top, v == null ? FINE : own + v)), at = to(s.thumb);
    return {
      n: list.length, max: top, at, big: list[to(s.step)].big > 1.2 ? "yes" : "no",
      say: `${at + 1} of ${top + 1}, ${at < 2 ? "big dots" : at > top - 2 ? "fine dots" : "medium dots"}`,
      tiles: list.map((x, i) => ({ q: `${x.css}px`, own: i === own ? "yes" : "no" })),
    };
  })();

  const is = (id: Sec) => s.sec === id;
  const post = s.post ? data.posts.find((p) => p.id === s.post) : undefined;
  const gPages = Math.max(1, Math.ceil(data.gallery.length / PER_SHEET));
  const gPage = Math.min(s.page, gPages - 1);
  const shown = data.gallery.slice(gPage * PER_SHEET, gPage * PER_SHEET + PER_SHEET);
  const theme = {
    "--card": c.card, "--cink": c.cink, "--tape": c.tape, "--shade": light ? "rgb(0 0 0/.26)" : "rgb(255 255 255/.20)", "--wall": c.wall,
    "--kt": c.kt, "--kl": c.kl, "--kc": c.fill[11], "--kd": c.fill[12],
    "--paper": t.paper, "--bar": t.bar, "--ink": t.ink, "--soft": t.soft, "--red": t.red, "--line": t.line,
    "--rink": t.rink, "--tag": t.tag,
    height: "100dvh",
  } as React.CSSProperties;

  const toList = (e: Ev) => go(e, "blog");
  const again = (e: Ev) => go(e, s.sec, s.page, s.post, false, true);
  // The key under the space bar: while the roll goes on it reads on (and from the end back to the top), else it types
  // the sheet again.
  const barLabel = s.more === "more" ? "keep reading" : s.more === "end" ? "back to the top" : "type it again";
  const onward = (e: Ev) => (s.more === "none" ? again(e) : touch(e, () => mRef.current?.page_(1), { noise: "bar" }));
  const back = (
    <button type="button" className="back" onClick={toList}>back to the list</button>
  );
  const ext = { target: "_blank", rel: "noopener noreferrer" };
  const stubs = [0, 1, 2, 3, 4, 5];
  const firstStub = Math.min(...stubs.filter((n) => !s.torn.includes(n)));

  return (
    <div className="ty" ref={rootRef} style={theme} data-big={fine.big} data-flat={flat ? "" : undefined}>
      <div className="rig" ref={backRef}>
        <div className="slip up" />
        <div className="slip" />
        <main className="view" ref={viewRef} aria-label="The sheet in the typewriter">
          <div className="tape" ref={tapeRef}>
            <div className="ink" ref={inkRef}>
              <div className="reel" aria-label="Paper, scrolls line by line">
                <div className="pin">
                  <div className="run">
                    {is("home") && (
                      <section className="part long hello">
                        <h1 tabIndex={-1} className="name">{data.name}</h1>
                        {data.lead && <p className="lead">{data.lead}</p>}
                        <div className="row" style={{ gap: "16px 24px" }}>
                          <button type="button" className="b hot" onClick={(e) => go(e, "projects")}>see my projects</button>
                          <p className="row" style={{ gap: "12px 24px" }}>
                            {data.links.map((l) => <a key={l.label} href={l.href} {...ext}>{l.label}</a>)}
                          </p>
                        </div>
                        <div className="badges">
                          {BADGES.map((b) => {
                            // eslint-disable-next-line @next/next/no-img-element -- 88×31 pixel art, drawn as it is
                            const img = <img src={`/typewriter/badges/${b.file}.png`} width={88} height={31} alt={b.alt} />;
                            const href = b.github ? (data.links.find((l) => l.label.toLowerCase() === "github")?.href ?? b.href) : b.href;
                            return href ? <a key={b.file} href={href} {...ext}>{img}</a> : <span key={b.file}>{img}</span>;
                          })}
                        </div>
                      </section>
                    )}

                    {is("blog") && !s.post && (
                      <section className="part long">
                        <h1 tabIndex={-1} className="t">Blog</h1>
                        {data.posts.length === 0 ? (
                          <p className="soft">Nothing typed here yet.</p>
                        ) : (
                          <>
                            <div className="sort" role="group" aria-label="Sort the posts">
                              {(Object.keys(SORTS) as SortBy[]).map((by) => {
                                const w = SORTS[by], on = s.by === by, now = w[s.back ? 2 : 1];
                                return (
                                  <button key={by} type="button" className="b" aria-pressed={on} aria-label={on ? `Sorted ${w[0]}, ${now}. Press to reverse` : `Sort ${w[0]}`} onClick={(e) => sort(e, by)}>
                                    {on ? now : w[0]}
                                  </button>
                                );
                              })}
                            </div>
                            <div className="strips">
                              {sorted.map((p) => (
                                <button key={p.id} type="button" className="strip" data-id={p.id} onClick={(e) => go(e, "blog", 0, p.id, true)}>
                                  <b>{p.title}</b>
                                  <span>{p.date}</span>
                                  <span>{p.topic}</span>
                                </button>
                              ))}
                            </div>
                          </>
                        )}
                      </section>
                    )}

                    {is("blog") && s.post && (
                      <section className="part long">
                        <h1 tabIndex={-1} className="t post">{post?.title ?? "This post is gone"}</h1>
                        <div className="meta">
                          <p className="row">
                            {post && <time className="soft" dateTime={post.iso}>{post.longDate}</time>}
                            {post && post.tags.length > 0 && <span className="tag">{post.tags.join(", ")}</span>}
                          </p>
                          <div className="row">
                            <button type="button" className="back" onClick={(e) => touch(e, () => set({ sheet: light ? "dark" : "light" }))}>{light ? "dark paper" : "light paper"}</button>
                            {back}
                          </div>
                        </div>
                        <div className="prose">
                          {post && <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeSanitize]}>{post.content}</ReactMarkdown>}
                        </div>
                        <p>{back}</p>
                      </section>
                    )}

                    {is("projects") && (
                      <section className="part long">
                        <h1 tabIndex={-1} className="t">Projects</h1>
                        {data.projects.length === 0 && <p className="soft">Nothing typed here yet.</p>}
                        {data.projects.map((p) => (
                          <article className="proj" key={p.id}>
                            <h2>{p.name}</h2>
                            <div className="d">
                              {p.desc && <p>{p.desc}</p>}
                              {p.stack.length > 0 && <p className="soft">{p.stack.join(", ")}</p>}
                            </div>
                            {p.links.length > 0 && (
                              <p className="lk">
                                {p.links.map((l) => <a key={l.label} href={l.href} aria-label={`${p.name}: ${l.label}`} {...ext}>{l.label}</a>)}
                              </p>
                            )}
                          </article>
                        ))}
                      </section>
                    )}

                    {is("cv") && (
                      <section className="part long">
                        <div className="head">
                          <h1 tabIndex={-1} className="t">CV</h1>
                          <button type="button" className="b hot" onClick={(e) => touch(e, saveCv)}>{s.saved ? "downloaded" : "download CV"}</button>
                        </div>
                        <dl className="cvl">
                          {data.cv.map((row) => (
                            <div className="item" key={row.dt}>
                              <dt>{row.dt}</dt>
                              <dd>{row.dd.map((l, i) => <span key={i}>{i > 0 && <br />}{i === 0 && row.dd.length > 1 ? <b>{l}</b> : l}</span>)}</dd>
                            </div>
                          ))}
                        </dl>
                      </section>
                    )}

                    {is("gallery") && (
                      <section className="part fill">
                        <div className="head">
                          <h1 tabIndex={-1} className="t">Gallery</h1>
                          {data.gallery.some((g) => g.kind === "image") && (
                            <button type="button" className="b" aria-pressed={s.photos} onClick={(e) => touch(e, () => set((q) => ({ photos: !q.photos })))}>
                              {s.photos ? "back to dots" : "show in colour"}
                            </button>
                          )}
                        </div>
                        {data.gallery.length === 0 ? (
                          <p className="soft">Nothing to show yet.</p>
                        ) : (
                          <div className="frames" data-n={shown.length}>
                            {shown.map((g) => <Picture key={g.id} item={g} colour={s.photos} ink={t.ink} hot={t.red} light={light} />)}
                          </div>
                        )}
                        {gPages > 1 && <Turn pages={gPages} page={gPage} show onTurn={(e, n) => go(e, "gallery", n, null, false, true)} />}
                      </section>
                    )}

                    {is("files") && (
                      <section className="part fill">
                        <h1 tabIndex={-1} className="t">Files</h1>
                        {data.files.length === 0 ? (
                          <p className="soft">Nothing to download yet.</p>
                        ) : (
                          <div className="files">
                            <div className="rows">
                              {data.files.map((f, i) => (
                                <button key={f.id} type="button" className="file" aria-pressed={s.file === i} onClick={(e) => pickFile(e, i)}>
                                  <b>{f.name}</b>
                                  <span>{f.size}</span>
                                  <span>{f.date}</span>
                                </button>
                              ))}
                            </div>
                            <div className="spot" aria-live="polite">
                              <p className="soft empty" data-on={s.stuck === null ? "yes" : "no"}>Pick a file. Its card gets taped here.</p>
                              {data.files.map((f, i) => (
                                <article key={f.id} className="card" data-card={i} data-tilt={i % 2 ? "right" : "left"} data-on={s.stuck === i ? "yes" : "no"}>
                                  <h2 className="ct">{f.name}</h2>
                                  {f.caption && <p>{f.caption}</p>}
                                  <p>{[f.folder, f.size, f.longDate].filter(Boolean).join(", ")}</p>
                                  <div className="row">
                                    <a className="get" href={f.href} onClick={(e) => touch(e, () => {})}>download{f.ext && ` the .${f.ext}`}</a>
                                    <button type="button" className="back" onClick={unstick}>take the card off</button>
                                  </div>
                                </article>
                              ))}
                            </div>
                          </div>
                        )}
                      </section>
                    )}

                    {is("contact") && (
                      <section className="part" style={{ paddingBottom: 12 }}>
                        <h1 tabIndex={-1} className="t" style={{ marginBottom: 0 }}>Contact</h1>
                        {data.email && <p className="mail"><a href={`mailto:${data.email}`}>{data.email}</a></p>}
                        {data.links.length > 0 && (
                          <dl className="contacts">
                            {data.links.map((l) => (
                              <div key={l.label} style={{ display: "contents" }}>
                                <dt>{l.label}</dt>
                                <dd><a href={l.href} {...ext}>{l.text ?? l.href}</a></dd>
                              </div>
                            ))}
                          </dl>
                        )}
                        {data.email && (
                          <>
                            <p className="soft" aria-live="polite">{s.note}</p>
                            <div className="stubs">
                              {stubs.map((i) => (
                                <button key={i} type="button" data-torn={s.torn.includes(i) ? "yes" : "no"} tabIndex={i === firstStub ? 0 : -1} aria-label={`Tear off a strip and copy ${data.email}`} onClick={(e) => { if (!s.torn.includes(i)) touch(e, () => tear(i), { noise: "rip" }); }}>
                                  {data.email}
                                </button>
                              ))}
                            </div>
                          </>
                        )}
                      </section>
                    )}

                    {is("login") && (
                      <section className="part">
                        <h1 tabIndex={-1} className="t">Login</h1>
                        <p className="lead">This door leads to the admin panel. You sign in with SSO at auth.bulbashenko.com.</p>
                        <div className="row" style={{ gap: "16px 24px" }}>
                          <a className="b hot" href="/admin" target="_blank" rel="noopener" onClick={(e) => touch(e, () => {})}>sign in with SSO</a>
                          <button type="button" className="back" onClick={(e) => go(e, s.from)}>back to {s.from}</button>
                        </div>
                        <div className="toys">
                          {DANCERS.map((d, i) => (
                            <div key={d.name} className={s.toys[i].level} style={s.toys[i].half}>
                              <picture>
                                <source media="(prefers-reduced-motion: reduce)" srcSet={`/typewriter/${d.name}-still.png`} />
                                <source type="image/webp" srcSet={`/typewriter/${d.name}.webp`} />
                                <img className={d.low ? "low" : undefined} src={`/typewriter/${d.name}.gif`} alt="" decoding="async" style={s.toys[i].spot} />
                              </picture>
                            </div>
                          ))}
                        </div>
                      </section>
                    )}

                    {is("settings") && (
                      <section className="part long">
                        <div className="head">
                          <h1 tabIndex={-1} className="t">Settings</h1>
                          <button type="button" className="back" onClick={(e) => go(e, s.from)}>back to {s.from}</button>
                        </div>
                        <dl className="set">
                          <dt>Sound</dt>
                          <dd role="group" aria-label="Sound">
                            {[false, true].map((v) => (
                              <button key={String(v)} type="button" className="b" aria-pressed={s.sound === v} onClick={(e) => touch(e, () => set({ sound: v }))}>{v ? "on" : "off"}</button>
                            ))}
                          </dd>
                          <dt>Paper</dt>
                          <dd role="group" aria-label="Paper">
                            {(["dark", "light"] as const).map((v) => (
                              <button key={v} type="button" className="b" aria-pressed={(v === "light") === light} onClick={(e) => touch(e, () => set({ sheet: v }))}>{v}</button>
                            ))}
                          </dd>
                          <dt>Colours</dt>
                          <dd role="group" aria-label="Colours">
                            {PAL_NAMES.map((v) => (
                              <button key={v} type="button" className="b" aria-pressed={pal === v} onClick={(e) => touch(e, () => set({ pal: v }))}>
                                <i style={{ background: `linear-gradient(90deg,${PALS[v].wall} 50%,${PALS[v].fill[4]} 50%)` }} />
                                {v === "green bar, pink" ? "pink bar" : v}
                              </button>
                            ))}
                          </dd>
                          <dt>Detail</dt>
                          <dd className="fine">
                            <div className="rule" style={{ "--n": fine.n } as React.CSSProperties}>
                              <div className="tiles" aria-hidden="true">
                                {fine.tiles.map((q, i) => <u key={i} style={{ "--q": q.q } as React.CSSProperties} data-own={q.own} />)}
                              </div>
                              <input type="range" min={0} max={fine.max} step={1} value={fine.at} aria-label="Detail, from big characters to small ones" aria-valuetext={fine.say} onInput={moveFine} onChange={moveFine} />
                            </div>
                            <span>{fine.say}</span>
                          </dd>
                          <dt>Admin</dt>
                          <dd><button type="button" className="back" onClick={(e) => go(e, "login")}>log in to the admin panel</button></dd>
                        </dl>
                      </section>
                    )}
                  </div>
                </div>
                <div className="tail" />
              </div>
            </div>
          </div>
          <button type="button" className="down" data-on={s.more === "none" && s.note === SPENT ? "again" : s.more} onClick={onward}>
            {barLabel}
            <svg width="20" height="20" viewBox="0 0 10 10" aria-hidden="true" fill="currentColor" shapeRendering="crispEdges"><path d="M4 1h2v5h2v1H7v1H6v1H4V8H3V7H2V6h2z" /></svg>
          </button>
        </main>
        <p className="vh" aria-live="polite">{s.post ? "Post opened" : `${s.sec} opened`}</p>
        <div className="ghosts" ref={ghostsRef} aria-hidden="true" inert />
      </div>
      <div className="fly" ref={flyRef} aria-hidden="true" inert />
      <canvas className="scene" ref={canvasRef} aria-hidden="true" />
      <button type="button" className="poke" aria-label="Poke the skull" onClick={() => mRef.current?.poke()} />
      <button type="button" className="cog" ref={gearRef} aria-label="Settings" title="Settings" aria-pressed={is("settings")} onClick={(e) => (is("settings") ? go(e, s.from) : go(e, "settings"))}>
        <span>settings</span>
      </button>
      <div className="rig" ref={frontRef}>
        <nav
          className="face"
          ref={faceRef}
          aria-label="Sections"
          onPointerDown={(e) => {
            const tg = e.target as HTMLElement;
            if (mRef.current && e.pointerType === "mouse" && !tg.closest("button,a,input")) {
              e.preventDefault();
              mRef.current.grab(e.nativeEvent);
            }
          }}
        >
          <div className="up">
            {PARTS.map((id) => (
              <button key={id} type="button" aria-current={is(id) ? "page" : undefined} data-down={is(id) ? "yes" : "no"} onClick={(e) => go(e, id)}>{id}</button>
            ))}
          </div>
          <div className="low">
            <button type="button" onClick={onward}>{barLabel}</button>
            <button type="button" className="set8" aria-current={is("login") ? "page" : undefined} data-down={is("login") ? "yes" : "no"} onClick={(e) => go(e, "login")}>login</button>
          </div>
        </nav>
      </div>
      <div className="air" ref={airRef} aria-hidden="true" inert />
      {/* Shown from the server's HTML until typist.js marks the root data-ready: the first drawing of the scene is
          long. A skeleton lies on the bar; the bar moves by CSS transform alone, so it keeps moving while that drawing
          holds the page. The animation is a lossless WebP (a quarter of the GIF's weight), the GIF is the fallback, and
          with reduced motion a still frame. */}
      <noscript>
        <style>{".ty .boot{display:none}"}</style>
      </noscript>
      <div className="boot" role="status">
        <div className="load" aria-hidden="true">
          <picture>
            <source media="(prefers-reduced-motion: reduce)" srcSet="/typewriter/boot-still.png" />
            <source type="image/webp" srcSet="/typewriter/boot.webp" />
            <img src="/typewriter/boot.gif" alt="" width={816} height={330} fetchPriority="high" decoding="async" />
          </picture>
          <div className="bar"><span><i /></span></div>
        </div>
        <p>warming up the typewriter…</p>
      </div>
    </div>
  );
}

/** The foot of a sheet whose words did not fit: which sheet this is, and a key to type the next one. */
function Turn({ pages, page, show = false, onTurn }: { pages: number; page: number; show?: boolean; onTurn: (e: SyntheticEvent, page: number) => void }) {
  const end = page >= pages - 1;
  return (
    <div className={show ? "turn on" : "turn"}>
      <span>sheet {Math.min(page, pages - 1) + 1} of {pages}</span>
      <button type="button" className="b" onClick={(e) => onTurn(e, end ? 0 : page + 1)}>{end ? "type sheet 1" : `type sheet ${page + 2}`}</button>
    </div>
  );
}

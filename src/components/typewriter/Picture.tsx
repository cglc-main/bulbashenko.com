"use client";

import { useEffect, useRef, useState } from "react";
import type { TwPicture } from "./types";

// One gallery frame. A picture is printed on the sheet in two inks, dot by dot like a nine-pin head (an ordered
// dither of the real image); "show in colour" lays the image itself over it. Videos play as they are.

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
/** One dot, in CSS px. */
const DOT = 3;

const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));

export function Picture({ item, colour, ink, hot, light }: { item: TwPicture; colour: boolean; ink: string; hot: string; light: boolean }) {
  const [ar, setAr] = useState(4 / 3);
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const still = item.kind === "image";
  const src = still ? (item.thumb ?? item.src) : null;

  useEffect(() => {
    if (!src) return;
    const i = new Image();
    i.decoding = "async";
    i.onload = () => {
      setAr(i.naturalWidth / i.naturalHeight || 4 / 3);
      setImg(i);
    };
    i.src = src;
    return () => {
      i.onload = null;
    };
  }, [src]);

  // Print again whenever the frame changes size or the inks change.
  useEffect(() => {
    const c = canvas.current;
    if (!c || !img) return;
    const print = () => {
      const w = Math.max(1, Math.round(c.clientWidth / DOT)), h = Math.max(1, Math.round(c.clientHeight / DOT));
      if (c.width === w && c.height === h && c.dataset.inks === ink + hot) return;
      c.width = w;
      c.height = h;
      c.dataset.inks = ink + hot;
      const x = c.getContext("2d", { willReadFrequently: true });
      if (!x) return;
      x.drawImage(img, 0, 0, w, h);
      const d = x.getImageData(0, 0, w, h), p = d.data, I = rgb(ink), H = rgb(hot);
      for (let k = 0; k < w * h; k++) {
        const r = p[k * 4], g = p[k * 4 + 1], b = p[k * 4 + 2], a = p[k * 4 + 3] / 255;
        const l = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
        // Light paper takes ink where the picture is dark, dark paper where it is light. Strong reds print in the hot
        // ink. Where the picture is transparent, the paper shows.
        const cover = Math.min(1, Math.max(0, (light ? 1 - l : l) * 1.15 - 0.05)) * a;
        const on = cover > BAYER[((k / w) | 0) % 4 * 4 + (k % w) % 4];
        const red = r > 150 && r > g * 1.6 && r > b * 1.6;
        const t = red ? H : I;
        p.set(on ? [t[0], t[1], t[2], 255] : [0, 0, 0, 0], k * 4);
      }
      x.putImageData(d, 0, 0);
    };
    print();
    const ro = new ResizeObserver(print);
    ro.observe(c);
    return () => ro.disconnect();
  }, [img, ink, hot, light]);

  return (
    <figure>
      <div style={{ "--ar": ar } as React.CSSProperties}>
        {still ? (
          <>
            <canvas ref={canvas} role="img" aria-label={item.caption} />
            {colour && (
              // eslint-disable-next-line @next/next/no-img-element -- served by the app itself (/m), already sized
              <img src={item.large ?? item.src} alt="" />
            )}
          </>
        ) : (
          <video src={item.src} controls preload="metadata" playsInline aria-label={item.caption} onLoadedMetadata={(e) => setAr(e.currentTarget.videoWidth / e.currentTarget.videoHeight || 16 / 9)} />
        )}
      </div>
      <figcaption>{item.caption}</figcaption>
    </figure>
  );
}

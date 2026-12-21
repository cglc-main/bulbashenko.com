// An A4 PDF in plain Courier, written by hand: no library, and the text in it can be selected and searched. A CV
// longer than a page goes on to more pages; a heading never ends a page without its first line.
// Courier in a PDF has Latin characters only (WinAnsi): anything else prints as "?".

const TOP = 776;
const BOTTOM = 56;

export function cvPdf(name: string, lead: string, rows: [string, string[]][], contacts: [string, string][]): string {
  const pages: { ops: string[]; links: string[] }[] = [{ ops: [], links: [] }];
  const page = () => pages[pages.length - 1];
  const esc = (t: string) =>
    t.replace(/[\u2018\u2019]/g, "'").replace(/[\u2013\u2014]/g, "-").replace(/[^\x20-\x7e]/g, "?").replace(/[\\()]/g, "\\$&");
  const X = 56;
  const W = 483;
  let y = TOP;
  /** Starts a new page unless `need` points still fit on this one. */
  const room = (need: number) => {
    if (y - need >= BOTTOM) return;
    pages.push({ ops: [], links: [] });
    y = TOP;
  };
  const text = (t: string, x: number, size: number, bold = false, grey = 0) =>
    page().ops.push(`BT /F${bold ? 2 : 1} ${size} Tf ${grey} g ${x} ${y} Td (${esc(t)}) Tj ET`);
  const wrap = (t: string, n: number) => {
    const L = [""];
    for (const w of t.split(/\s+/)) {
      if ((L[L.length - 1] + " " + w).trim().length > n) L.push(w);
      else L[L.length - 1] = (L[L.length - 1] + " " + w).trim();
    }
    return L;
  };

  text(name, X, 26, true);
  y -= 22;
  for (const l of wrap(lead, 80)) {
    room(13);
    text(l, X, 10);
    y -= 13;
  }
  y -= 13;
  for (const [label, url] of contacts) {
    room(14);
    text(label, X, 10);
    page().links.push(`<</Type/Annot/Subtype/Link/Border[0 0 0]/Rect[${X} ${y - 3} ${X + label.length * 6} ${y + 9}]/A<</S/URI/URI(${esc(url)})>>>>`);
    y -= 14;
  }
  y -= 8;
  for (const [head, lines] of rows) {
    const heads = wrap(head, 18);
    const body = lines.flatMap((l, i) => wrap(l, 57).map((p) => ({ p, bold: lines.length > 1 && i === 0 })));
    // The rule, the heading and the first line of the entry stay together.
    room(12 + Math.max(heads.length, Math.min(body.length, 1)) * 14);
    page().ops.push(`.75 G 1 w [2 2] 0 d ${X} ${y + 4} m ${X + W} ${y + 4} l S`);
    y -= 12;
    const top = y;
    let hy = y;
    for (const l of heads) {
      y = hy;
      text(l, X, 10, true);
      hy -= 14;
    }
    y = top;
    for (const { p, bold } of body) {
      const n = pages.length;
      room(14);
      if (pages.length !== n) hy = y;
      text(p, X + 138, 10, bold);
      y -= 14;
    }
    y = Math.min(y, hy) - 4;
  }

  // Objects: 1 catalog, 2 page tree, 3-4 fonts, 5 info, then per page: the page, its content, its links.
  const obj: string[] = [];
  const kids: number[] = [];
  const add = (o: string) => obj.push(o);
  add("<</Type/Catalog/Pages 2 0 R>>");
  add(""); // the page tree, once the pages have numbers
  add("<</Type/Font/Subtype/Type1/BaseFont/Courier/Encoding/WinAnsiEncoding>>");
  add("<</Type/Font/Subtype/Type1/BaseFont/Courier-Bold/Encoding/WinAnsiEncoding>>");
  add(`<</Title(${esc(name)}, CV)/Author(${esc(name)})>>`);
  for (const p of pages) {
    const at = obj.length + 1;
    const links = p.links.map((_, i) => `${at + 2 + i} 0 R`).join(" ");
    const content = p.ops.join("\n");
    kids.push(at);
    add(`<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Resources<</Font<</F1 3 0 R/F2 4 0 R>>>>/Contents ${at + 1} 0 R/Annots[${links}]>>`);
    add(`<</Length ${content.length}>>\nstream\n${content}\nendstream`);
    p.links.forEach(add);
  }
  obj[1] = `<</Type/Pages/Kids[${kids.map((k) => `${k} 0 R`).join(" ")}]/Count ${kids.length}>>`;

  let s = "%PDF-1.4\n";
  const offsets = obj.map((o, i) => {
    const p = s.length;
    s += `${i + 1} 0 obj\n${o}\nendobj\n`;
    return p;
  });
  const x = s.length;
  return (
    s +
    `xref\n0 ${obj.length + 1}\n0000000000 65535 f \n` +
    offsets.map((p) => String(p).padStart(10, "0") + " 00000 n \n").join("") +
    `trailer\n<</Size ${obj.length + 1}/Root 1 0 R/Info 5 0 R>>\nstartxref\n${x}\n%%EOF\n`
  );
}

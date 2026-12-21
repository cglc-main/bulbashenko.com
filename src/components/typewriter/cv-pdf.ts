// A one-page A4 PDF in plain Courier, written by hand: no library, and the text in it can be selected and searched.
// Courier in a PDF has Latin characters only (WinAnsi): anything else prints as "?".

export function cvPdf(name: string, lead: string, rows: [string, string[]][], contacts: [string, string][]): string {
  const out: string[] = [];
  const links: string[] = [];
  const esc = (t: string) =>
    t.replace(/[\u2018\u2019]/g, "'").replace(/[\u2013\u2014]/g, "-").replace(/[^\x20-\x7e]/g, "?").replace(/[\\()]/g, "\\$&");
  const X = 56;
  const W = 483;
  let y = 776;
  const text = (t: string, x: number, size: number, bold = false, grey = 0) =>
    out.push(`BT /F${bold ? 2 : 1} ${size} Tf ${grey} g ${x} ${y} Td (${esc(t)}) Tj ET`);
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
    text(l, X, 10);
    y -= 13;
  }
  y -= 13;
  for (const [label, url] of contacts) {
    text(label, X, 10);
    links.push(`<</Type/Annot/Subtype/Link/Border[0 0 0]/Rect[${X} ${y - 3} ${X + label.length * 6} ${y + 9}]/A<</S/URI/URI(${esc(url)})>>>>`);
    y -= 14;
  }
  y -= 8;
  for (const [head, lines] of rows) {
    out.push(`.75 G 1 w [2 2] 0 d ${X} ${y + 4} m ${X + W} ${y + 4} l S`);
    y -= 12;
    const top = y;
    let hy = y;
    for (const l of wrap(head, 18)) {
      y = hy;
      text(l, X, 10, true);
      hy -= 14;
    }
    y = top;
    lines.forEach((l, i) =>
      wrap(l, 57).forEach((p) => {
        text(p, X + 138, 10, lines.length > 1 && i === 0);
        y -= 14;
      }),
    );
    y = Math.min(y, hy) - 4;
  }
  const body = out.join("\n");
  const n = links.length;
  const obj = [
    "<</Type/Catalog/Pages 2 0 R>>",
    "<</Type/Pages/Kids[3 0 R]/Count 1>>",
    `<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Resources<</Font<</F1 4 0 R/F2 5 0 R>>>>/Contents 6 0 R/Annots[${links.map((_, i) => 8 + i + " 0 R").join(" ")}]>>`,
    "<</Type/Font/Subtype/Type1/BaseFont/Courier/Encoding/WinAnsiEncoding>>",
    "<</Type/Font/Subtype/Type1/BaseFont/Courier-Bold/Encoding/WinAnsiEncoding>>",
    `<</Length ${body.length}>>\nstream\n${body}\nendstream`,
    `<</Title(${esc(name)}, CV)/Author(${esc(name)})>>`,
    ...links,
  ];
  let s = "%PDF-1.4\n";
  const at = obj.map((o, i) => {
    const p = s.length;
    s += `${i + 1} 0 obj\n${o}\nendobj\n`;
    return p;
  });
  const x = s.length;
  return (
    s +
    `xref\n0 ${n + 8}\n0000000000 65535 f \n` +
    at.map((p) => String(p).padStart(10, "0") + " 00000 n \n").join("") +
    `trailer\n<</Size ${n + 8}/Root 1 0 R/Info 7 0 R>>\nstartxref\n${x}\n%%EOF\n`
  );
}

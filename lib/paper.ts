import { LETTER, OFFSETS } from "./letter";

/* ------------------------------------------------------------------
   Paper renderer: lays the letter out once (so characters land where
   they finally belong, like a real typewriter) and draws the typed
   prefix with per-character ink variation onto a canvas texture.
   ------------------------------------------------------------------ */

export const PW = 1024;
export const PH = 1560;
const M = 70;
const FS = 27;
const LH = 37;
const TOP = 160;
// canvas can't read CSS vars, so resolve next/font's generated family name at draw time
const family = () => {
  const v = typeof document !== "undefined" ? getComputedStyle(document.documentElement).getPropertyValue("--font-type").trim() : "";
  return `${v ? `${v}, ` : ""}"Courier New", monospace`;
};
let FONT = `${FS}px "Courier New", monospace`;
const refreshFonts = () => {
  FONT = `${FS}px ${family()}`;
};
const INK = "17, 16, 15";

/* the live paper canvas, for exporting the sheet as an image */
let live: HTMLCanvasElement | null = null;
export const setPaperCanvas = (c: HTMLCanvasElement) => void (live = c);
export const getPaperCanvas = () => live;

type Line = { seg: number; start: number; end: number; x: number; y: number };
export type Layout = { lines: Line[]; cw: number; signRuleY: number };
export type Caret = { x: number; y: number };
export const PAPER_MARGIN = M;
export const LINE_H = LH;

const rnd = (i: number) => {
  const s = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
  return s - Math.floor(s);
};

function wrap(t: string, max: number) {
  const out: { start: number; end: number }[] = [];
  let s = 0;
  while (s < t.length) {
    if (t.length - s <= max) {
      out.push({ start: s, end: t.length });
      break;
    }
    let e = t.lastIndexOf(" ", s + max);
    if (e <= s) e = s + max;
    out.push({ start: s, end: e });
    s = t[e] === " " ? e + 1 : e;
  }
  if (!out.length) out.push({ start: 0, end: 0 });
  return out;
}

export function layoutLetter(ctx: CanvasRenderingContext2D): Layout {
  refreshFonts();
  ctx.font = FONT;
  const cw = ctx.measureText("M").width;
  const max = Math.floor((PW - 2 * M) / cw);
  const lines: Line[] = [];
  let y = TOP;
  let signRuleY = 0;
  LETTER.forEach((seg, i) => {
    if (seg.kind === "sign") y += LH * 0.9;
    wrap(seg.text, max).forEach((w) => {
      const len = w.end - w.start;
      const x = seg.kind === "p" ? Math.round((PW - len * cw) / 2) : M + (seg.kind === "closing" ? 0 : 10);
      lines.push({ seg: i, start: w.start, end: w.end, x, y });
      y += LH;
    });
    if (seg.kind === "sign") {
      signRuleY = y - LH + 13;
      y += 12;
    } else if (seg.kind !== "memo") y += LH * 0.95;
  });
  return { lines, cw, signRuleY };
}

/** paper stock: colour, fibres, soft edges and the pre-printed header */
export function makePaperBase(left = "platen.1964", right = "boring office"): HTMLCanvasElement {
  refreshFonts();
  const c = document.createElement("canvas");
  c.width = PW;
  c.height = PH;
  const g = c.getContext("2d")!;
  g.fillStyle = "#f3eee2";
  g.fillRect(0, 0, PW, PH);
  const img = g.getImageData(0, 0, PW, PH);
  for (let i = 0; i < img.data.length; i += 4) {
    const n = (Math.random() - 0.5) * 9;
    img.data[i] += n;
    img.data[i + 1] += n;
    img.data[i + 2] += n * 0.9;
  }
  g.putImageData(img, 0, 0);
  // fibres
  g.globalAlpha = 0.05;
  g.strokeStyle = "#7a6f5a";
  for (let i = 0; i < 260; i++) {
    const x = Math.random() * PW;
    const y = Math.random() * PH;
    const a = Math.random() * Math.PI;
    const l = 4 + Math.random() * 14;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
    g.stroke();
  }
  g.globalAlpha = 1;
  // edge shading
  const ex = g.createLinearGradient(0, 0, PW, 0);
  ex.addColorStop(0, "rgba(90,70,40,0.07)");
  ex.addColorStop(0.06, "rgba(90,70,40,0)");
  ex.addColorStop(0.94, "rgba(90,70,40,0)");
  ex.addColorStop(1, "rgba(90,70,40,0.08)");
  g.fillStyle = ex;
  g.fillRect(0, 0, PW, PH);
  // header
  g.font = FONT;
  g.fillStyle = `rgba(${INK}, 0.9)`;
  g.textBaseline = "alphabetic";
  g.fillText(left, M, 92);
  g.fillText(right, PW - M - g.measureText(right).width, 92);
  g.fillStyle = `rgba(${INK}, 0.85)`;
  g.fillRect(M - 4, 103, PW - 2 * M + 8, 2);
  return c;
}

function stamp(g: CanvasRenderingContext2D, ch: string, x: number, y: number, seed: number) {
  if (ch === " ") return;
  const r1 = rnd(seed);
  const r2 = rnd(seed + 7.1);
  const dx = x + (r2 - 0.5) * 0.7;
  const dy = y + (r1 - 0.5) * 0.9;
  g.globalAlpha = 0.86 + r1 * 0.14;
  g.fillText(ch, dx, dy);
  g.globalAlpha *= 0.55;
  g.strokeText(ch, dx, dy); // ink spread into the fibres

}

function caretMark(g: CanvasRenderingContext2D, x: number, y: number, cw: number) {
  g.globalAlpha = 0.9;
  g.fillStyle = "#b2412f";
  g.fillRect(x, y + 6, cw, 2.5);
  g.fillStyle = `rgb(${INK})`;
}

export function drawLetter(g: CanvasRenderingContext2D, base: HTMLCanvasElement, L: Layout, count: number, showCaret: boolean): Caret {
  g.globalAlpha = 1;
  g.drawImage(base, 0, 0);
  g.textBaseline = "alphabetic";
  g.fillStyle = `rgb(${INK})`;
  g.strokeStyle = `rgb(${INK})`;
  g.lineWidth = 0.9;

  // caret: last segment started, local position inside it
  let si = 0;
  for (let i = LETTER.length - 1; i >= 0; i--) if (count >= OFFSETS[i]) { si = i; break; }
  const local = Math.min(count - OFFSETS[si], LETTER[si].text.length);
  let caret: Caret = { x: L.lines[0].x, y: L.lines[0].y };

  for (const ln of L.lines) {
    const seg = LETTER[ln.seg];
    const typed = Math.max(0, Math.min(count - OFFSETS[ln.seg] - ln.start, ln.end - ln.start));
    g.font = FONT;
    for (let k = 0; k < typed; k++) stamp(g, seg.text[ln.start + k], ln.x + k * L.cw, ln.y, OFFSETS[ln.seg] + ln.start + k);
    if (ln.seg === si && local >= ln.start) caret = { x: ln.x + (local - ln.start) * L.cw, y: ln.y };
  }
  if (count >= OFFSETS[5]) {
    g.globalAlpha = 0.8;
    for (let x = M; x < PW - M; x += 7) g.fillRect(x, L.signRuleY, 3, 2);
  }
  if (showCaret) caretMark(g, caret.x, caret.y, L.cw);
  g.globalAlpha = 1;
  return caret;
}

export function drawCompose(g: CanvasRenderingContext2D, base: HTMLCanvasElement, text: string): Caret {
  g.globalAlpha = 1;
  g.drawImage(base, 0, 0);
  g.font = FONT;
  g.textBaseline = "alphabetic";
  g.fillStyle = `rgb(${INK})`;
  g.strokeStyle = `rgb(${INK})`;
  g.lineWidth = 0.9;
  const cw = g.measureText("M").width;
  const max = Math.floor((PW - 2 * M) / cw);
  let y = TOP;
  let idx = 0;
  let caret: Caret = { x: M, y };
  const paras = text.split("\n");
  paras.forEach((p, pi) => {
    const lines = wrap(p, max);
    lines.forEach((w, li) => {
      for (let k = w.start; k < w.end; k++) stamp(g, p[k], M + (k - w.start) * cw, y, idx + k);
      caret = { x: M + (w.end - w.start) * cw, y };
      if (li < lines.length - 1 || pi < paras.length - 1) y += LH;
    });
    idx += p.length + 1;
  });
  caretMark(g, caret.x, caret.y, cw);
  g.globalAlpha = 1;
  return caret;
}

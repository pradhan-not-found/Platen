export type Seg = { kind: "p" | "closing" | "sign" | "memo"; text: string };

export const LETTER: Seg[] = [
  {
    kind: "p",
    text: "From the moment our love intertwined, my life has been graced with its happiest blessing. Though our beginning was marked by uncertainties, every twist and turn has proven to be worth the journey. Now, as we celebrate our first month together, it feels as though time itself has bent to our love\u2014what is but a few weeks feels like a lifetime of shared hearts.",
  },
  {
    kind: "p",
    text: "You have come to know me beyond the surface, seeing not only my smile but the shadows I carry, not only my words but the silence between them. In return, I have discovered the depths of your soul, and in that discovery, I have found a love that is rare, profound, and timeless.",
  },
  {
    kind: "p",
    text: "I promise to stand by you through every season of our lives\u2014through days of joy and laughter, through nights of sorrow and doubt, and through the quiet, ordinary hours that weave the fabric of our story. My devotion will remain steadfast, unwavering, and true, for love is not measured by perfection but by constancy.",
  },
  {
    kind: "p",
    text: "Happy first month, my love. May this be only the beginning of countless months and years filled with tenderness, laughter, and the enduring strength of our togetherness.",
  },
  { kind: "closing", text: "With you, forever feels not like a distant dream, but a living reality." },
  { kind: "sign", text: "boring office" },
  { kind: "memo", text: "old memory of new time ...." },
];

export const OFFSETS = (() => {
  let o = 0;
  return LETTER.map((s) => {
    const start = o;
    o += s.text.length + 1; // +1 tick = carriage return between segments
    return start;
  });
})();

export const TOTAL = OFFSETS[OFFSETS.length - 1] + LETTER[LETTER.length - 1].text.length;

/** character at a tick; undefined = carriage return between segments */
export function charAt(count: number): string | undefined {
  for (let i = LETTER.length - 1; i >= 0; i--) {
    if (count >= OFFSETS[i]) return LETTER[i].text[count - OFFSETS[i]];
  }
  return undefined;
}

export function typedText(count: number) {
  return LETTER.map((seg, i) => (count < OFFSETS[i] ? "" : seg.text.slice(0, count - OFFSETS[i]))).join(" ");
}

/** Counts words: runs of letters/digits, allowing inner apostrophes and hyphens. */
export function countWords(text: string) {
  const m = text.match(/[\p{L}\p{N}][\p{L}\p{N}'\u2019-]*/gu);
  return m ? m.length : 0;
}

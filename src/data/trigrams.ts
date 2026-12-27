// A compact presence filter for triples of adjacent UTF-16 code units.
// Keep five low bits per character, truncated to 14 bits overall. Collisions
// can only cause an extra scan. A missing bit proves the text cannot match.
const MASK = 0x3fff;
export const WORDS_PER_CHUNK = (MASK + 1) / 32;

function roll(previous: number, unit: number) {
  return ((previous << 5) | (unit & 31)) & MASK;
}

export function indexTrigrams(text: string, bits: Uint32Array) {
  let gram = 0;
  for (let i = 0; i < text.length; i++) {
    gram = roll(gram, text.charCodeAt(i));
    if (i >= 2) bits[gram >>> 5] |= 1 << (gram & 31);
  }
}

export function queryTrigrams(term: string) {
  // Limit the prefilter cost of a long paste. The final scan uses the full text.
  const length = Math.min(term.length, 66);
  const grams = new Uint16Array(Math.max(0, length - 2));
  let gram = 0;
  for (let i = 0; i < length; i++) {
    gram = roll(gram, term.charCodeAt(i));
    if (i >= 2) grams[i - 2] = gram;
  }
  return grams;
}

export function mightContain(bits: Uint32Array, grams: Uint16Array) {
  for (let i = 0; i < grams.length; i++) {
    const gram = grams[i];
    if (!(bits[gram >>> 5] & (1 << (gram & 31)))) return false;
  }
  return true;
}

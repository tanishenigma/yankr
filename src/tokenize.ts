// Shared by build script AND runtime so index and query tokens always match.

const STOP = new Set([
  "a", "an", "the", "to", "in", "of", "on", "for", "and", "or", "how", "do", "i",
  "my", "me", "is", "it", "with", "into", "from", "this", "that", "what", "can", "you",
]);

/** Very light suffix stemmer: deleting/deleted/deletes -> delete-ish stem. Deterministic, tiny. */
export function stem(w: string): string {
  if (w.length <= 3) return w;
  if (w.endsWith("ies") && w.length > 4) return w.slice(0, -3) + "y";
  if (w.endsWith("ing") && w.length > 5) w = w.slice(0, -3);
  else if (w.endsWith("ed") && w.length > 4) w = w.slice(0, -2);
  else if (w.endsWith("es") && w.length > 4) w = w.slice(0, -2);
  else if (w.endsWith("s") && !w.endsWith("ss") && w.length > 3) w = w.slice(0, -1);
  // collapse trailing 'e' so delete/deleting/deleted converge to "delet"
  if (w.endsWith("e") && w.length > 3) w = w.slice(0, -1);
  return w;
}

/** Natural-language tokens: lowercase, strip punctuation, drop stopwords, stem. */
export function tokenize(text: string): string[] {
  const out: string[] = [];
  for (const raw of text.toLowerCase().split(/[^a-z0-9]+/)) {
    if (!raw || STOP.has(raw)) continue;
    out.push(stem(raw));
  }
  return out;
}

/** Normalize a keybind for exact reverse lookup: "<C-r>" -> "<c-r>", trims spaces.
 *  Case is kept outside <...> because Vim keys are case-sensitive ("G" != "g", "K" != "k"). */
export function normalizeKeys(keys: string): string {
  return keys.trim().replace(/\s+/g, " ").replace(/<[^>]+>/g, (m) => m.toLowerCase());
}

/** Trigrams of a token, padded so short words still produce grams. */
export function trigrams(token: string): string[] {
  const s = `_${token}_`;
  const out: string[] = [];
  for (let i = 0; i + 3 <= s.length; i++) out.push(s.slice(i, i + 3));
  return out;
}

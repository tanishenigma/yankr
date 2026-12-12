import type { CommandEntry, SearchIndex } from "../src/types";
import { FIELD } from "../src/types";
import { normalizeKeys, tokenize, trigrams } from "../src/tokenize";

/** Pure index builder shared by scripts/build-index.ts and tests. */
export function buildIndex(input: CommandEntry[], synonymGroups: string[][] = []): SearchIndex {
  const entries = [...input].sort((a, b) => a.tier - b.tier || b.popularity - a.popularity);

  // token -> (entryIdx -> max weight)
  const tokMap = new Map<string, Map<number, number>>();
  const add = (tok: string, idx: number, w: number) => {
    let m = tokMap.get(tok);
    if (!m) tokMap.set(tok, (m = new Map()));
    if ((m.get(idx) ?? 0) < w) m.set(idx, w);
  };
  const keysExact: Record<string, number[]> = {};
  const phrases: Record<string, number[]> = {};
  const addKey = (k: string, idx: number) => {
    if (!k) return;
    const arr = (keysExact[k] ??= []);
    if (!arr.includes(idx)) arr.push(idx);
  };

  entries.forEach((e, i) => {
    for (const phrase of e.intents) {
      const pt = tokenize(phrase);
      for (const t of pt) add(t, i, FIELD.intent);
      const key = pt.join(" ");
      if (key) { const arr = (phrases[key] ??= []); if (!arr.includes(i)) arr.push(i); }
    }
    for (const t of tokenize(e.title)) add(t, i, FIELD.title);
    for (const t of e.keys.toLowerCase().split(/[^a-z0-9]+/)) if (t) add(t, i, FIELD.keys);
    const nk = normalizeKeys(e.keys);
    addKey(nk, i);
    if (nk.includes("<leader>")) {
      addKey(nk.replaceAll("<leader>", "space"), i);
      addKey(nk.replaceAll("<leader>", "<space>"), i);
      addKey(nk.replaceAll("<leader>", " ").replace(/\s+/g, " ").trim(), i);
    }
  });

  const tokens: Record<string, number[]> = {};
  const trig: Record<string, string[]> = {};
  for (const tok of [...tokMap.keys()].sort()) {
    const flat: number[] = [];
    for (const [idx, w] of tokMap.get(tok)!) flat.push(idx, w);
    tokens[tok] = flat;
    for (const g of new Set(trigrams(tok))) (trig[g] ??= []).push(tok);
  }

  const synSets = new Map<string, Set<string>>();
  for (const group of synonymGroups) {
    const toks = [...new Set(group.flatMap((w) => tokenize(w)))];
    for (const t of toks) {
      let s = synSets.get(t);
      if (!s) synSets.set(t, (s = new Set()));
      for (const o of toks) if (o !== t) s.add(o);
    }
  }
  const synonyms: Record<string, string[]> = {};
  for (const [t, s] of synSets) if (s.size) synonyms[t] = [...s];

  return { version: 1, entries, tokens, keysExact, trigrams: trig, synonyms, phrases };
}

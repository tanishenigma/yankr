import { toolOf, type SearchIndex, type SearchOptions, type SearchResult } from "./types";
import { normalizeKeys, tokenize, trigrams } from "./tokenize";

/** Rebuild derivable index parts that the build strips to keep the bundle small. */
function derive(index: SearchIndex): { trig: Record<string, string[]>; phrases: Record<string, number[]> } {
  let trig = index.trigrams;
  if (!trig) {
    trig = {};
    for (const t of Object.keys(index.tokens)) for (const g of new Set(trigrams(t))) (trig[g] ??= []).push(t);
  }
  let phrases = index.phrases;
  if (!phrases) {
    phrases = {};
    index.entries.forEach((e, i) => {
      for (const p of e.intents) {
        const k = tokenize(p).join(" ");
        if (!k) continue;
        const arr = (phrases![k] ??= []);
        if (!arr.includes(i)) arr.push(i);
      }
    });
  }
  return { trig, phrases };
}

interface Posting {
  idx: Int32Array;
  w: Float32Array;
}

const Q_EXACT = 1;
const Q_SYN = 0.85;
const Q_PREFIX = 0.75;
const Q_TYPO = 0.55;
const Q_INFIX = 0.6; // query sits inside a longer word: "scheme" in "colorscheme"
const REVERSE_BOOST = 1000;
const MAX_PREFIX_TOKENS = 64;

/** Optimal-string-alignment Damerau-Levenshtein with early exit above max. */
function dl(a: string, b: string, max: number, rows: Int32Array[]): number {
  const n = a.length, m = b.length;
  if (Math.abs(n - m) > max) return max + 1;
  const [p2, p1, cur] = rows;
  let prev2 = p2, prev = p1, row = cur;
  for (let j = 0; j <= m; j++) prev[j] = j;
  for (let i = 1; i <= n; i++) {
    row[0] = i;
    let rowMin = i;
    for (let j = 1; j <= m; j++) {
      const cost = a.charCodeAt(i - 1) === b.charCodeAt(j - 1) ? 0 : 1;
      let v = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, prev2[j - 2] + 1);
      row[j] = v;
      if (v < rowMin) rowMin = v;
    }
    if (rowMin > max) return max + 1;
    const t = prev2; prev2 = prev; prev = row; row = t;
  }
  return prev[m];
}

export function createSearcher(index: SearchIndex) {
  const entries = index.entries;
  const N = entries.length;
  const postings = new Map<string, Posting>();
  for (const tok in index.tokens) {
    const flat = index.tokens[tok];
    const k = flat.length >> 1;
    const p: Posting = { idx: new Int32Array(k), w: new Float32Array(k) };
    for (let i = 0; i < k; i++) { p.idx[i] = flat[2 * i]; p.w[i] = flat[2 * i + 1]; }
    postings.set(tok, p);
  }
  const sorted = Object.keys(index.tokens).sort();
  const keysExact = new Map(Object.entries(index.keysExact));
  const derived = derive(index);
  const phrases = new Map(Object.entries(derived.phrases));
  const PHRASE_BOOST = 50; // query equals a whole intent phrase: beats any bag-of-words match, below reverse keybind
  const synonyms = index.synonyms;
  const trig = derived.trig;
  // lowercase haystack per entry for the subsequence (fzf-style) fallback
  const hay = index.entries.map((e) => (e.title + " " + e.intents.join(" ") + " " + e.keys).toLowerCase());

  const tier = new Uint8Array(N);
  const staticBonus = new Float64Array(N);
  for (let i = 0; i < N; i++) {
    const e = entries[i];
    tier[i] = e.tier;
    staticBonus[i] = (4 - e.tier) * 0.6 + (e.popularity / 100) * 1.5 + Math.max(0, 1.2 - 0.15 * e.keys.length);
  }

  // reusable buffers
  const score = new Float64Array(N);
  const tokBest = new Float64Array(N);
  const matched = new Uint16Array(N);
  const boost = new Float64Array(N);
  const touched = new Int32Array(N);
  const tokTouched = new Int32Array(N);
  const inTouched = new Uint8Array(N);
  const inTok = new Uint8Array(N);
  const dlRows = [new Int32Array(64), new Int32Array(64), new Int32Array(64)];
  const trigCount = new Map<string, number>();

  let nTouched = 0;
  let nTok = 0;

  function apply(tok: string, q: number) {
    const p = postings.get(tok);
    if (!p) return;
    const { idx, w } = p;
    for (let i = 0; i < idx.length; i++) {
      const e = idx[i];
      const v = w[i] * q;
      if (!inTok[e]) { inTok[e] = 1; tokTouched[nTok++] = e; tokBest[e] = v; }
      else if (v > tokBest[e]) tokBest[e] = v;
    }
  }

  function lowerBound(t: string): number {
    let lo = 0, hi = sorted.length;
    while (lo < hi) { const mid = (lo + hi) >> 1; if (sorted[mid] < t) lo = mid + 1; else hi = mid; }
    return lo;
  }

  /** Tightest window in h containing q as a subsequence (greedy from each start). 0 = no match. */
  function subseqSpan(h: string, q: string): number {
    let best = 0, tries = 0;
    for (let s0 = h.indexOf(q[0]); s0 >= 0 && tries < 16; s0 = h.indexOf(q[0], s0 + 1), tries++) {
      let j = s0 + 1, ok = true;
      for (let k = 1; k < q.length; k++) {
        const p = h.indexOf(q[k], j);
        if (p < 0) { ok = false; break; }
        j = p + 1;
      }
      if (!ok) break; // later starts cannot match if this one ran out of text
      const span = j - s0;
      if (best === 0 || span < best) best = span;
      if (span === q.length) break;
    }
    return best;
  }

  /** Last-resort fuzzy pass: letters in order, close together ("lzygt" -> lazygit). Only for entries not yet scored. */
  function fuzzyPass(compact: string, opts?: SearchOptions) {
    for (let i = 0; i < N; i++) {
      if (inTouched[i] || !passes(i, opts)) continue;
      const span = subseqSpan(hay[i], compact);
      if (!span) continue;
      const ratio = compact.length / span;
      if (ratio < 0.5) continue;
      inTouched[i] = 1; touched[nTouched++] = i;
      score[i] = 3 * 0.4 * ratio * ratio * (1 + staticBonus[i] / 8);
    }
  }

  function typo(t: string) {
    const len = t.length;
    if (len < 4 || len > 60) return;
    const max = len >= 7 ? 2 : 1;
    trigCount.clear();
    for (const g of trigrams(t)) {
      const list = trig[g];
      if (list) for (const c of list) trigCount.set(c, (trigCount.get(c) ?? 0) + 1);
    }
    for (const [c, n] of trigCount) {
      if (n < 2 || Math.abs(c.length - len) > max || c.length > 60) continue;
      if (dl(t, c, max, dlRows) <= max) apply(c, Q_TYPO);
    }
  }

  function passes(i: number, o: SearchOptions | undefined): boolean {
    if (!o) return true;
    const e = entries[i];
    if (o.editor && e.editor !== o.editor) return false;
    if (o.scopes && o.scopes.length && !o.scopes.includes(e.scope)) return false;
    if (o.modes && o.modes.length && !o.modes.includes(e.mode)) return false;
    if (o.tools && o.tools.length && !o.tools.includes(toolOf(e))) return false;
    return true;
  }

  function topK(limit: number, opts: SearchOptions | undefined): SearchResult[] {
    const outIdx: number[] = [];
    const outScore: number[] = [];
    for (let k = 0; k < nTouched; k++) {
      const i = touched[k];
      const s = score[i];
      if (s <= 0 || !passes(i, opts)) continue;
      if (outIdx.length === limit && s <= outScore[limit - 1]) continue;
      let p = outIdx.length < limit ? outIdx.length : limit - 1;
      if (outIdx.length < limit) { outIdx.push(i); outScore.push(s); }
      while (p > 0 && outScore[p - 1] < s) { outIdx[p] = outIdx[p - 1]; outScore[p] = outScore[p - 1]; p--; }
      outIdx[p] = i; outScore[p] = s;
    }
    return outIdx.map((i, k) => ({ idx: i, entry: entries[i], score: outScore[k] }));
  }

  function search(q: string, opts?: SearchOptions): SearchResult[] {
    const limit = opts?.limit ?? 20;
    const trimmed = q.trim();
    if (!trimmed) {
      const out: SearchResult[] = [];
      for (let i = 0; i < N && out.length < limit; i++)
        if (tier[i] === 1 && passes(i, opts)) out.push({ idx: i, entry: entries[i], score: 0 });
      return out.sort((a, b) => b.entry.popularity - a.entry.popularity);
    }

    // reset previous state
    for (let k = 0; k < nTouched; k++) { const i = touched[k]; score[i] = 0; matched[i] = 0; boost[i] = 0; inTouched[i] = 0; }
    nTouched = 0;

    const nk = normalizeKeys(trimmed);
    const rev = keysExact.get(nk);
    if (rev) for (const i of rev) {
      if (!inTouched[i]) { inTouched[i] = 1; touched[nTouched++] = i; }
      boost[i] = REVERSE_BOOST;
    }

    const qt = tokenize(trimmed);
    const nq = qt.length;
    const ph = nq ? phrases.get(qt.join(" ")) : undefined;
    if (ph) for (const i of ph) {
      if (!inTouched[i]) { inTouched[i] = 1; touched[nTouched++] = i; }
      if (boost[i] < PHRASE_BOOST) boost[i] = PHRASE_BOOST;
    }
    for (let t = 0; t < nq; t++) {
      const tok = qt[t];
      nTok = 0;
      const hasExact = postings.has(tok);
      apply(tok, Q_EXACT);
      const syn = Object.hasOwn(synonyms, tok) ? synonyms[tok] : undefined;
      if (syn) for (const s of syn) apply(s, Q_SYN);
      if (t === nq - 1) {
        let j = lowerBound(tok);
        const end = Math.min(sorted.length, j + MAX_PREFIX_TOKENS);
        for (; j < end && sorted[j].startsWith(tok); j++) if (sorted[j] !== tok) apply(sorted[j], Q_PREFIX);
      }
      if (!hasExact && tok.length >= 3) {
        for (let j = 0; j < sorted.length; j++) {
          const w = sorted[j];
          if (w.length > tok.length && w.indexOf(tok) >= 0) apply(w, Q_INFIX);
        }
      }
      if (!hasExact) typo(tok);
      for (let k = 0; k < nTok; k++) {
        const i = tokTouched[k];
        inTok[i] = 0;
        if (!inTouched[i]) { inTouched[i] = 1; touched[nTouched++] = i; }
        score[i] += tokBest[i];
        matched[i]++;
      }
    }

    for (let k = 0; k < nTouched; k++) {
      const i = touched[k];
      let s = score[i];
      if (nq > 0 && s > 0) { const c = matched[i] / nq; s *= c * c; }
      // Relevance dominates; ease/popularity scale it by at most ~1.5x so a tier-1 synonym hit never beats an exact hit.
      if (s > 0 || boost[i] > 0) s = s * (1 + staticBonus[i] / 8) + boost[i];
      score[i] = s;
    }
    let res = topK(limit, opts);
    const compact = trimmed.toLowerCase().replace(/\s+/g, "");
    if (res.length < 5 && compact.length >= 3 && compact.length <= 24) {
      fuzzyPass(compact, opts);
      res = topK(limit, opts);
    }
    return res;
  }

  return { search };
}

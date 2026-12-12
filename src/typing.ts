import "./styles.css";
import "./typing.css";
import { initTheme } from "./themes";
import { mountPalette } from "./palette";
import { ENGLISH, CODE, KEYBINDS } from "./words";

initTheme();
mountPalette();

type Mode = "time" | "words";
type Content = "english" | "code" | "keybinds";
type CaretStyle = "block" | "underscore" | "bar";
interface Config { mode: Mode; amount: number; content: Content; punct: boolean; nums: boolean; caret: CaretStyle }

const AMOUNTS: Record<Mode, number[]> = { time: [15, 30, 60, 120], words: [10, 25, 50, 100] };
const CFG_KEY = "yankr:type";

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const bar = $("ty-bar"), main = $("ty-main"), wrap = $("ty-wrap"), wordsEl = $("ty-words");
const caret = $("ty-caret"), input = $<HTMLInputElement>("ty-input"), blurMsg = $("ty-blur");
const wpmEl = $("ty-wpm"), countEl = $("ty-count"), resultEl = $("ty-result"), statusEl = $("ty-status");

interface Store { cfg?: Config; pb?: Record<string, number> }
function load(): Store {
  try { return JSON.parse(localStorage.getItem(CFG_KEY) || "{}") as Store; } catch { return {}; }
}
function save(s: Store) { try { localStorage.setItem(CFG_KEY, JSON.stringify(s)); } catch { /* ignore */ } }

const store = load();
const cfg: Config = { mode: "time", amount: 30, content: "english", punct: false, nums: false, caret: "underscore", ...store.cfg };

// ---------- word generation ----------
const pick = <T,>(a: readonly T[]) => a[(Math.random() * a.length) | 0];
function genWord(prev: string): string {
  const pool = cfg.content === "code" ? CODE : cfg.content === "keybinds" ? KEYBINDS : ENGLISH;
  if (cfg.nums && Math.random() < 0.12) return String((Math.random() * (Math.random() < 0.5 ? 100 : 10000)) | 0);
  let w = pick(pool);
  for (let i = 0; i < 3 && w === prev; i++) w = pick(pool);
  if (cfg.punct && cfg.content === "english") {
    const r = Math.random();
    if (prev === "" || /[.!?]$/.test(prev)) w = w[0].toUpperCase() + w.slice(1);
    if (r < 0.08) w += ".";
    else if (r < 0.14) w += ",";
    else if (r < 0.16) w += "?";
    else if (r < 0.18) w += "!";
    else if (r < 0.2) w = `"${w}"`;
    else if (r < 0.22) w = `(${w})`;
    else if (r < 0.24) w += ";";
  }
  return w;
}

// ---------- state ----------
let words: string[] = [];
let typed: string[] = [];
let wordEls: HTMLElement[] = [];
let cur = 0;
let started = 0;
let finished = false;
let timerId = 0;
let rafPending = false;
let scrollY = 0;
let armTab = false;
// per-second samples
let samples: { wpm: number; raw: number }[] = [];
let rawKeys = 0, lastRawKeys = 0;
let correctKeys = 0, wrongKeys = 0;

function buildWordEl(w: string): HTMLElement {
  const d = document.createElement("div");
  d.className = "ty-word";
  for (const ch of w) {
    const s = document.createElement("span");
    s.className = "ty-c";
    s.textContent = ch;
    d.appendChild(s);
  }
  return d;
}

function appendWords(n: number) {
  const frag = document.createDocumentFragment();
  for (let i = 0; i < n; i++) {
    const w = genWord(words[words.length - 1] ?? "");
    words.push(w); typed.push("");
    const el = buildWordEl(w);
    wordEls.push(el); frag.appendChild(el);
  }
  wordsEl.appendChild(frag);
}

function reset() {
  clearInterval(timerId);
  words = []; typed = []; wordEls = []; cur = 0; started = 0; finished = false; scrollY = 0;
  samples = []; rawKeys = lastRawKeys = correctKeys = wrongKeys = 0; armTab = false;
  wordsEl.textContent = "";
  wordsEl.style.transform = "";
  appendWords(cfg.mode === "words" ? cfg.amount : 60);
  main.classList.remove("running");
  resultEl.hidden = true;
  wrap.hidden = false;
  wpmEl.textContent = "0";
  countEl.textContent = cfg.mode === "time" ? String(cfg.amount) : `0/${cfg.amount}`;
  renderBar(); renderStatus(0);
  queueCaret();
  focusInput();
}

// ---------- per-char rendering (only touch current word) ----------
function paintWord(i: number) {
  const el = wordEls[i], w = words[i], t = typed[i];
  const kids = el.children;
  // remove previous extras
  while (kids.length > [...w].length) el.lastChild!.remove();
  const wc = [...w], tc = [...t];
  for (let k = 0; k < wc.length; k++) {
    const s = kids[k] as HTMLElement;
    const cls = k >= tc.length ? "ty-c" : tc[k] === wc[k] ? "ty-c ok" : "ty-c bad";
    if (s.className !== cls) s.className = cls;
  }
  for (let k = wc.length; k < tc.length; k++) {
    const s = document.createElement("span");
    s.className = "ty-c extra"; s.textContent = tc[k];
    el.appendChild(s);
  }
  el.classList.toggle("err", i < cur && t !== w);
}

function queueCaret() {
  if (rafPending) return;
  rafPending = true;
  requestAnimationFrame(() => { rafPending = false; placeCaret(); });
}

function placeCaret() {
  const el = wordEls[cur];
  if (!el) return;
  const n = [...typed[cur]].length;
  const kids = el.children;
  let x: number, y: number;
  // x from bounding rects relative to the words container: offsetLeft depends on which ancestor is the
  // offsetParent and double-counted the word's own offset, pushing the caret far ahead of the text.
  const base = wordsEl.getBoundingClientRect().left;
  y = el.offsetTop;
  if (n < kids.length) x = kids[n].getBoundingClientRect().left - base;
  else if (kids.length) x = kids[kids.length - 1].getBoundingClientRect().right - base;
  else x = el.getBoundingClientRect().left - base;
  // scroll: keep the current line as line 2 once past line 2
  const lh = (wordEls[0]?.offsetHeight) || 32;
  const line = Math.round(y / lh);
  const want = Math.max(0, line - 1) * lh;
  if (want !== scrollY) { scrollY = want; wordsEl.style.transform = `translateY(${-scrollY}px)`; }
  const ch = caret.offsetHeight;
  caret.style.transform = `translate(${x}px, ${y - scrollY + (lh - ch) / 2}px)`;
}

// ---------- input ----------
function startIfNeeded() {
  if (started) return;
  started = performance.now();
  main.classList.add("running");
  timerId = window.setInterval(tick, 1000);
}

function tick() {
  const secs = Math.round((performance.now() - started) / 1000);
  const wpm = liveWpm();
  samples.push({ wpm, raw: (rawKeys - lastRawKeys) * 60 / 5 });
  lastRawKeys = rawKeys;
  wpmEl.textContent = String(Math.round(wpm));
  if (cfg.mode === "time") {
    countEl.textContent = String(Math.max(0, cfg.amount - secs));
    if (secs >= cfg.amount) return finish();
  }
  renderStatus(wpm);
}

function correctChars(upto: number, includeCur: boolean): number {
  let c = 0;
  for (let i = 0; i < upto; i++) if (typed[i] === words[i]) c += [...words[i]].length + 1;
  if (includeCur) {
    const w = [...words[upto] ?? ""], t = [...typed[upto] ?? ""];
    if (t.length <= w.length && t.every((ch, k) => ch === w[k])) c += t.length;
  }
  return c;
}
function liveWpm(): number {
  const min = (performance.now() - started) / 60000;
  return min > 0 ? correctChars(cur, true) / 5 / min : 0;
}

function typeChar(ch: string) {
  if (finished) return;
  startIfNeeded();
  rawKeys++;
  if (ch === " ") {
    if (typed[cur] === "") return; // ignore leading space
    if (cur >= words.length - 1 && cfg.mode === "words") { cur++; return finish(); }
    const prev = cur++;
    paintWord(prev);
    if (cfg.mode === "time" && words.length - cur < 40) appendWords(40);
    if (cfg.mode === "words") countEl.textContent = `${cur}/${cfg.amount}`;
  } else {
    const w = [...words[cur]], t = [...typed[cur]];
    if (t.length >= w.length + 10) return;
    if (w[t.length] === ch) correctKeys++; else wrongKeys++;
    typed[cur] += ch;
    paintWord(cur);
    // words mode: finish on last word fully correct
    if (cfg.mode === "words" && cur === words.length - 1 && typed[cur] === words[cur]) { cur++; return finish(); }
  }
  queueCaret();
}

function backspace(word: boolean) {
  if (finished || !started) return;
  if (typed[cur] === "") {
    if (cur === 0 || typed[cur - 1] === words[cur - 1]) return; // only into an erroneous previous word
    cur--;
    if (!word) { paintWord(cur); queueCaret(); return; }
  }
  typed[cur] = word ? "" : [...typed[cur]].slice(0, -1).join("");
  paintWord(cur);
  queueCaret();
}

input.addEventListener("beforeinput", (e) => {
  e.preventDefault();
  const t = e.inputType;
  if (t === "insertText" || t === "insertCompositionText" || t === "insertReplacementText") {
    for (const ch of e.data ?? "") typeChar(ch);
  } else if (t === "deleteContentBackward") backspace(false);
  else if (t === "deleteWordBackward" || t === "deleteSoftLineBackward") backspace(true);
});
// fallback for browsers that let text slip through
input.addEventListener("input", () => { if (input.value) { for (const ch of input.value) typeChar(ch); input.value = ""; } });

document.addEventListener("keydown", (e) => {
  if (e.ctrlKey && e.shiftKey && (e.key === "P" || e.key === "p")) { e.preventDefault(); cycleMode(); return; }
  if (e.key === "Escape") {
    // Esc only leaves the typing box (so ":" opens the command menu); it never restarts the test
    if (document.querySelector("[data-palette-open], .palette[open], dialog[open]")) return;
    e.preventDefault(); input.blur(); return;
  }
  const inBar = bar.contains(document.activeElement);
  if (e.key === "Tab" && (document.activeElement === input || !resultEl.hidden)) {
    e.preventDefault();
    if (armTab) { armTab = false; (bar.querySelector<HTMLElement>('[aria-pressed="true"]'))?.focus(); }
    else armTab = true;
    return;
  }
  if (e.key === "Enter" && armTab) { e.preventDefault(); reset(); return; }
  armTab = false;
  if (inBar) {
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      const all = [...bar.querySelectorAll<HTMLElement>(".ty-opt")];
      const i = all.indexOf(document.activeElement as HTMLElement);
      all[(i + (e.key === "ArrowRight" ? 1 : all.length - 1)) % all.length]?.focus();
      e.preventDefault();
    }
    return;
  }
  // printable key while unfocused: refocus input
  const a = document.activeElement;
  const editable = a instanceof HTMLInputElement || a instanceof HTMLTextAreaElement || (a as HTMLElement | null)?.isContentEditable;
  if (!editable && !e.ctrlKey && !e.metaKey && !e.altKey && e.key.length === 1 && e.key !== ":" && resultEl.hidden) focusInput();
});

function focusInput() { input.focus({ preventScroll: true }); }
wrap.addEventListener("click", focusInput);
input.addEventListener("focus", () => { wrap.classList.remove("blurred"); blurMsg.hidden = true; });
input.addEventListener("blur", () => { wrap.classList.add("blurred"); blurMsg.hidden = false; });
window.addEventListener("resize", queueCaret);

// ---------- mode bar ----------
function opt(label: string, pressed: boolean, on: () => void): HTMLButtonElement {
  const b = document.createElement("button");
  b.type = "button"; b.className = "ty-opt"; b.textContent = label;
  b.setAttribute("aria-pressed", String(pressed));
  b.addEventListener("click", () => { on(); persist(); reset(); });
  return b;
}
function group(label: string, ...btns: HTMLButtonElement[]) {
  const g = document.createElement("div");
  g.className = "ty-group"; g.setAttribute("role", "group"); g.setAttribute("aria-label", label);
  g.append(...btns);
  return g;
}
/** Caret style buttons: change the look only, so no test restart. */
function caretOpt(c: CaretStyle): HTMLButtonElement {
  const b = document.createElement("button");
  b.type = "button"; b.className = "ty-opt"; b.textContent = c;
  b.setAttribute("aria-pressed", String(cfg.caret === c));
  b.addEventListener("click", () => {
    cfg.caret = c; persist(); wrap.dataset.caret = c;
    bar.querySelectorAll<HTMLElement>("[data-caret-opt]").forEach((x) => x.setAttribute("aria-pressed", String(x.textContent === c)));
    placeCaret();
    focusInput();
  });
  b.dataset.caretOpt = "";
  return b;
}
function renderBar() {
  const focusedLabel = bar.contains(document.activeElement) ? (document.activeElement as HTMLElement).textContent : null;
  bar.textContent = "";
  bar.append(
    group("options",
      opt("@ punct", cfg.punct, () => { cfg.punct = !cfg.punct; }),
      opt("# numbers", cfg.nums, () => { cfg.nums = !cfg.nums; })),
    group("mode", ...(["time", "words"] as Mode[]).map((m) =>
      opt(m, cfg.mode === m, () => { if (cfg.mode !== m) { cfg.mode = m; cfg.amount = AMOUNTS[m][1]; } }))),
    group("amount", ...AMOUNTS[cfg.mode].map((n) => opt(String(n), cfg.amount === n, () => { cfg.amount = n; }))),
    group("content", ...(["english", "code", "keybinds"] as Content[]).map((c) =>
      opt(c, cfg.content === c, () => { cfg.content = c; }))),
    group("caret", ...(["underscore", "block", "bar"] as CaretStyle[]).map(caretOpt)),
  );
  wrap.dataset.caret = cfg.caret;
  if (focusedLabel) [...bar.querySelectorAll<HTMLElement>(".ty-opt")].find((b) => b.textContent === focusedLabel)?.focus();
}
function persist() { store.cfg = { ...cfg }; save(store); }

const CYCLE: [Mode, number][] = [...AMOUNTS.time.map((n) => ["time", n] as [Mode, number]), ...AMOUNTS.words.map((n) => ["words", n] as [Mode, number])];
function cycleMode() {
  const i = CYCLE.findIndex(([m, n]) => m === cfg.mode && n === cfg.amount);
  [cfg.mode, cfg.amount] = CYCLE[(i + 1) % CYCLE.length];
  persist(); reset();
}

function modeLabel() { return `${cfg.content} · ${cfg.amount}${cfg.mode === "time" ? "s" : " words"}${cfg.punct ? " · punct" : ""}${cfg.nums ? " · nums" : ""}`; }
function renderStatus(wpm: number) {
  statusEl.innerHTML = `<span class="mode">TYPE</span><span class="info"></span><span class="wpm">wpm ${Math.round(wpm)}</span>`;
  (statusEl.querySelector(".info") as HTMLElement).textContent = modeLabel();
}

// ---------- results ----------
function finish() {
  if (finished) return;
  finished = true;
  clearInterval(timerId);
  const elapsed = Math.min((performance.now() - started) / 1000, cfg.mode === "time" ? cfg.amount : Infinity);
  const min = Math.max(elapsed, 0.001) / 60;
  const last = Math.min(cur, words.length);
  let correct = 0, incorrect = 0, extra = 0, missed = 0, wordCorrectChars = 0;
  for (let i = 0; i <= Math.min(last, words.length - 1); i++) {
    const w = [...words[i]], t = [...typed[i]];
    if (i === last && t.length === 0) break;
    for (let k = 0; k < Math.max(w.length, t.length); k++) {
      if (k >= w.length) extra++;
      else if (k >= t.length) { if (i < last) missed++; }
      else if (t[k] === w[k]) correct++; else incorrect++;
    }
    if (typed[i] === words[i]) wordCorrectChars += w.length + (i < last ? 1 : 0);
    else if (i === last && t.every((c, k) => c === w[k])) wordCorrectChars += t.length;
  }
  const wpm = wordCorrectChars / 5 / min;
  const raw = (correct + incorrect + extra + Math.max(0, last - 1)) / 5 / min;
  const acc = correctKeys + wrongKeys ? (correctKeys / (correctKeys + wrongKeys)) * 100 : 0;
  // final partial second
  if (samples.length === 0 || elapsed - samples.length > 0.3) samples.push({ wpm, raw: (rawKeys - lastRawKeys) * 60 / 5 / Math.max(elapsed - samples.length, 0.3) });
  const raws = samples.map((s) => s.raw);
  const mean = raws.reduce((a, b) => a + b, 0) / (raws.length || 1);
  const sd = Math.sqrt(raws.reduce((a, b) => a + (b - mean) ** 2, 0) / (raws.length || 1));
  const consistency = mean ? Math.max(0, 100 * (1 - sd / mean)) : 0;

  const key = `${cfg.mode}-${cfg.amount}-${cfg.content}-${+cfg.punct}${+cfg.nums}`;
  const pbs = store.pb ?? (store.pb = {});
  const prevPb = pbs[key] ?? 0;
  const isPb = wpm > prevPb && acc >= 50 && wpm > 0;
  if (isPb) { pbs[key] = Math.round(wpm * 100) / 100; save(store); }

  main.classList.remove("running");
  wrap.hidden = true;
  input.blur();
  resultEl.hidden = false;
  resultEl.innerHTML = `
    <div class="ty-big">
      <div class="ty-stat"><small>wpm</small><b>${Math.round(wpm)}</b></div>
      <div class="ty-stat"><small>acc</small><b>${Math.round(acc)}%</b></div>
      ${isPb ? `<span class="ty-pb">new pb ✨</span>` : prevPb ? `<span class="ty-k">pb ${Math.round(prevPb)}</span>` : ""}
    </div>
    ${chart(samples)}
    <div class="ty-small">
      <span>raw <b>${Math.round(raw)}</b></span>
      <span>consistency <b>${Math.round(consistency)}%</b></span>
      <span>time <b>${Math.round(elapsed)}s</b></span>
      <span class="ty-chars" title="correct / incorrect / extra / missed">chars <b class="g">${correct}</b>/<b class="r">${incorrect}</b>/<b class="p">${extra}</b>/<b class="o">${missed}</b></span>
      <span class="ty-k">${modeLabel()}</span>
    </div>`;
  renderStatus(wpm);
}

function chart(s: { wpm: number; raw: number }[]): string {
  if (s.length < 2) return "";
  const W = 600, H = 90, P = 4;
  const max = Math.max(10, ...s.map((x) => Math.max(x.wpm, x.raw)));
  const pts = (f: (x: { wpm: number; raw: number }) => number) =>
    s.map((x, i) => `${(P + (i / (s.length - 1)) * (W - 2 * P)).toFixed(1)},${(H - P - (f(x) / max) * (H - 2 * P)).toFixed(1)}`).join(" ");
  return `<svg class="ty-chart" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="wpm per second">
    <line x1="0" y1="${H - P}" x2="${W}" y2="${H - P}" stroke="var(--surface1)" stroke-width="1" vector-effect="non-scaling-stroke"/>
    <polyline points="${pts((x) => x.raw)}" fill="none" stroke="var(--overlay0)" stroke-width="1.5" vector-effect="non-scaling-stroke"/>
    <polyline points="${pts((x) => x.wpm)}" fill="none" stroke="var(--mauve)" stroke-width="2" vector-effect="non-scaling-stroke"/>
  </svg>`;
}

reset();

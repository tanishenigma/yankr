import "./palette.css";
import { THEMES, applyTheme, currentTheme } from "./themes";

interface Cmd {
  id: string;
  group: string;
  title: string;
  hint?: string;
  keywords?: string;
  swatch?: string[];
  theme?: string;
  run: () => void;
}

let root: HTMLDivElement | null = null;
let input: HTMLInputElement;
let list: HTMLUListElement;
let prompt: HTMLSpanElement;
let items: Cmd[] = [];
let sel = 0;
let returnFocus: HTMLElement | null = null;
let themeAtOpen = "";

const go = (href: string) => () => { location.href = href; };
const cmd = (id: string) => () => { window.dispatchEvent(new CustomEvent("yankr:cmd", { detail: { id } })); };

function commands(): Cmd[] {
  const base: Cmd[] = [
    { id: "nav-search", group: "Navigate", title: "Search", hint: "/", run: go("/") },
    { id: "nav-manual", group: "Navigate", title: "Manual", hint: "/learn/", keywords: "learn lessons", run: go("/learn/") },
    { id: "nav-ref", group: "Navigate", title: "Full reference", hint: "/learn/#reference", run: go("/learn/#reference") },
    { id: "nav-practice", group: "Navigate", title: "Practice", hint: "/practice/", keywords: "playground", run: go("/practice/") },
    { id: "nav-type", group: "Navigate", title: "Typing speed test", hint: "/type/", keywords: "wpm", run: go("/type/") },
    { id: "lazy", group: "Commands", title: "Toggle LazyVim filter", run: cmd("lazy") },
    { id: "editor", group: "Commands", title: "Cycle editor", run: cmd("editor") },
    { id: "help", group: "Commands", title: "Help", hint: "?", run: cmd("help") },
    { id: "share", group: "Commands", title: "Copy link to this search", keywords: "share url", run: cmd("share") },
  ];
  const themes: Cmd[] = THEMES.map((t) => ({
    id: "theme-" + t.id, group: "Colorscheme", title: "colorscheme " + t.id, hint: t.name,
    keywords: "theme colo " + t.name, swatch: t.swatch, theme: t.id,
    run: () => applyTheme(t.id, true),
  }));
  return [...base, ...themes];
}

/** Every way to leave Vim: they all end at the "you finally quit" page. */
const QUIT = /^:?(q|q!|quit|quit!|qa|qa!|qall|qall!|quita|quita!|quitall|quitall!|wq|wq!|wqa|wqa!|wqall|wqall!|x|x!|xit|exit|xa|xa!|xall|xall!|cq|cq!|cquit|ZZ|ZQ)$/;
const EX = /^:?(?:%|\d+(?:,\d+)?|'<,'>)?(?:s\/.*|g\/.*|[a-z]+!?(?:\s.*)?)$/;
function exItem(q: string): Cmd | null {
  const raw = q.trim();
  // easter egg: :wq (and :x) never run, they save-and-quit the site
  const quit = raw.match(QUIT);
  if (quit) {
    const c = quit[1];
    return { id: "easter", group: "Run vim command", title: `${/^Z/.test(c) ? c : ":" + c}  (quit vim)`, run: go("/saved/?c=" + encodeURIComponent(c)) };
  }
  if (!raw.startsWith(":") && !/^(%|\d+,\d+)?s\//.test(raw) && !/^(wq?|q!?|x)$/.test(raw)) return null;
  if (!EX.test(raw)) return null;
  const c = raw.startsWith(":") ? raw : ":" + raw;
  if (c.length < 2) return null;
  return { id: "ex", group: "Run vim command", title: `Practice ${c} in playground`, run: go("/practice/?cmd=" + encodeURIComponent(c)) };
}

/** Subsequence match; returns matched indices or null. Lower score is better. */
function match(text: string, q: string): { idx: number[]; score: number } | null {
  const t = text.toLowerCase();
  const idx: number[] = [];
  let j = 0, score = 0, last = -1;
  for (let i = 0; i < q.length; i++) {
    const c = q[i];
    if (c === " ") { const k = t.indexOf(" ", j); if (k < 0) return null; idx.push(k); j = k + 1; last = k; continue; }
    const k = t.indexOf(c, j);
    if (k < 0) return null;
    score += last < 0 ? k : k - last - 1;
    idx.push(k); last = k; j = k + 1;
  }
  return { idx, score };
}

function filter(qRaw: string): { c: Cmd; idx: number[] }[] {
  let q = qRaw.trim().toLowerCase().replace(/^:/, "");
  // "theme foo" / "colo foo" -> colorscheme search
  q = q.replace(/^(themes?|colo\w*)\s*/, (m) => (m.trim() ? "colorscheme " : m));
  const all = commands();
  const out: { c: Cmd; idx: number[]; s: number }[] = [];
  if (!q) return all.map((c) => ({ c, idx: [] }));
  for (const c of all) {
    const m = match(c.title, q);
    if (m) { out.push({ c, idx: m.idx, s: m.score }); continue; }
    const k = match((c.keywords ?? "") + " " + (c.hint ?? ""), q);
    if (k) out.push({ c, idx: [], s: k.score + 50 });
  }
  out.sort((a, b) => a.s - b.s);
  const ex = exItem(qRaw);
  const res = out.map(({ c, idx }) => ({ c, idx }));
  if (ex) res.unshift({ c: ex, idx: [] });
  return res;
}

function hl(text: string, idx: number[]): DocumentFragment {
  const f = document.createDocumentFragment();
  const set = new Set(idx);
  let buf = "";
  for (let i = 0; i < text.length; i++) {
    if (set.has(i)) {
      if (buf) { f.append(buf); buf = ""; }
      const m = document.createElement("mark");
      m.textContent = text[i];
      f.append(m);
    } else buf += text[i];
  }
  if (buf) f.append(buf);
  return f;
}

function render(): void {
  const res = filter(input.value);
  items = res.map((r) => r.c);
  list.textContent = "";
  let group = "";
  res.forEach(({ c, idx }, i) => {
    if (c.group !== group) {
      group = c.group;
      const h = document.createElement("li");
      h.className = "pal-group";
      h.setAttribute("role", "presentation");
      h.textContent = group;
      list.append(h);
    }
    const li = document.createElement("li");
    li.className = "pal-item";
    li.id = "pal-" + i;
    li.setAttribute("role", "option");
    li.dataset.i = String(i);
    const title = document.createElement("span");
    title.className = "pal-title";
    title.append(hl(c.title, idx));
    li.append(title);
    if (c.swatch) {
      const sw = document.createElement("span");
      sw.className = "pal-sw";
      for (const col of c.swatch) { const s = document.createElement("i"); s.style.background = col; sw.append(s); }
      li.append(sw);
    }
    if (c.hint) { const h = document.createElement("span"); h.className = "pal-hint"; h.textContent = c.hint; li.append(h); }
    list.append(li);
  });
  if (!items.length) {
    const li = document.createElement("li");
    li.className = "pal-empty";
    li.textContent = "no matching command";
    list.append(li);
  }
  select(Math.min(sel, Math.max(0, items.length - 1)), false);
}

function select(i: number, preview = true): void {
  if (!items.length) { input.removeAttribute("aria-activedescendant"); sel = 0; return; }
  sel = (i + items.length) % items.length;
  list.querySelector(".pal-item.on")?.classList.remove("on");
  list.querySelector('[aria-selected="true"]')?.setAttribute("aria-selected", "false");
  const el = document.getElementById("pal-" + sel);
  if (el) { el.classList.add("on"); el.setAttribute("aria-selected", "true"); el.scrollIntoView({ block: "nearest" }); }
  input.setAttribute("aria-activedescendant", "pal-" + sel);
  if (preview) {
    const t = items[sel].theme;
    applyTheme(t ?? themeAtOpen, false);
  }
}

function close(revert: boolean): void {
  if (!root || root.hidden) return;
  if (revert) applyTheme(themeAtOpen, false);
  root.hidden = true;
  delete document.documentElement.dataset.paletteOpen; // other pages check [data-palette-open]
  input.setAttribute("aria-expanded", "false");
  returnFocus?.focus?.();
}

function runSel(): void {
  const c = items[sel];
  if (!c) return;
  close(!c.theme);
  c.run();
}

export function openPalette(query = "", vim = false): void {
  mountPalette();
  if (!root!.hidden) return;
  returnFocus = document.activeElement as HTMLElement | null;
  themeAtOpen = currentTheme();
  prompt.textContent = vim ? ":" : "›";
  root!.hidden = false;
  document.documentElement.dataset.paletteOpen = "";
  input.setAttribute("aria-expanded", "true");
  input.value = query;
  sel = 0;
  render();
  input.focus();
}

function isTyping(t: EventTarget | null): boolean {
  const el = t as HTMLElement | null;
  return !!el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName));
}

export function mountPalette(): void {
  if (root) return;
  root = document.createElement("div");
  root.className = "pal-back";
  root.hidden = true;
  root.innerHTML =
    '<div class="pal" role="dialog" aria-modal="true" aria-label="Command palette">' +
    '<div class="pal-bar"><span class="pal-prompt"></span>' +
    '<input class="pal-input" type="text" role="combobox" aria-expanded="false" aria-controls="pal-list" aria-autocomplete="list" autocomplete="off" spellcheck="false" placeholder="type a command, colorscheme, :wq…" /></div>' +
    '<ul class="pal-list" id="pal-list" role="listbox" aria-label="Commands"></ul>' +
    '<div class="pal-foot"><span><kbd>↑↓</kbd> move</span><span><kbd>⏎</kbd> run</span><span><kbd>esc</kbd> close</span></div></div>';
  document.body.append(root);
  input = root.querySelector(".pal-input")!;
  list = root.querySelector(".pal-list")!;
  prompt = root.querySelector(".pal-prompt")!;

  input.addEventListener("input", () => { sel = 0; render(); select(0); });
  input.addEventListener("keydown", (e) => {
    const k = e.key;
    if (k === "ArrowDown" || (e.ctrlKey && k === "n")) { e.preventDefault(); select(sel + 1); }
    else if (k === "ArrowUp" || (e.ctrlKey && k === "p")) { e.preventDefault(); select(sel - 1); }
    else if (k === "Enter") { e.preventDefault(); runSel(); }
    else if (k === "Escape") { e.preventDefault(); e.stopPropagation(); close(true); }
    else if (k === "Tab") e.preventDefault();
    else if (k === "Backspace" && !input.value) { e.preventDefault(); close(true); }
    e.stopPropagation(); // keep page shortcuts out
  });
  list.addEventListener("mousemove", (e) => {
    const li = (e.target as HTMLElement).closest<HTMLElement>(".pal-item");
    if (li && +li.dataset.i! !== sel) select(+li.dataset.i!);
  });
  list.addEventListener("mousedown", (e) => e.preventDefault());
  list.addEventListener("click", (e) => {
    const li = (e.target as HTMLElement).closest<HTMLElement>(".pal-item");
    if (li) { select(+li.dataset.i!, false); runSel(); }
  });
  root.addEventListener("mousedown", (e) => { if (e.target === root) close(true); });

  window.addEventListener("keydown", (e) => {
    if ((e.metaKey || e.ctrlKey) && !e.altKey && e.key.toLowerCase() === "k") {
      e.preventDefault(); e.stopImmediatePropagation();
      if (root!.hidden) openPalette(); else close(true);
    } else if (e.key === ":" && !e.metaKey && !e.ctrlKey && !e.altKey && root!.hidden && !isTyping(e.target) && !document.querySelector("dialog[open]")) {
      e.preventDefault(); e.stopImmediatePropagation();
      openPalette("", true);
    } else if (e.key === "Backspace" && !e.metaKey && !e.ctrlKey && !e.altKey && root!.hidden && !isTyping(e.target) && !document.querySelector("dialog[open]")) {
      // Backspace = go back, like a file browser. Fall back to home when there is no in-site history.
      e.preventDefault();
      const fromSite = document.referrer.startsWith(location.origin);
      if (fromSite && history.length > 1) history.back();
      else if (location.pathname !== "/") location.href = "/";
    }
  }, true);
}

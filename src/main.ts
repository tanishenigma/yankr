import "./styles.css";
import index from "./generated/index.json";
import { createSearcher } from "./search";
import type { SearchIndex, SearchOptions } from "./types";
import { ResultsView, toast, typewriter } from "./ui";
import { registerMnemonics, pulse } from "./mnemonics";
import { initTheme } from "./themes";
import { mountPalette, openPalette } from "./palette";
import { mountTooltips } from "./tooltip";

initTheme();
mountPalette();
mountTooltips();

const idx = index as unknown as SearchIndex;
const searcher = createSearcher(idx);
const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

const input = $<HTMLInputElement>("q");
const field = input.parentElement as HTMLElement;
const toastEl = $("toast");
const chipEditor = $<HTMLButtonElement>("chipEditor");
const chipLazy = $<HTMLButtonElement>("chipLazy");

const store = {
  get(k: string): string | null { try { return localStorage.getItem("yankr:" + k); } catch { return null; } },
  set(k: string, v: string): void { try { localStorage.setItem("yankr:" + k, v); } catch { /* ignore */ } },
};

// editors are data-driven
const editors = ["all", ...Array.from(new Set(idx.entries.map((e) => e.editor))).sort()];
let editor = store.get("editor") ?? "all";
if (!editors.includes(editor)) editor = "all";
let lazy = store.get("lazy") === "1";

const view = new ResultsView(
  $<HTMLUListElement>("results"), input, $("drop"), $("empty"), $("pill"),
  (i) => { view.select(i); copy(); },
);

function opts(): SearchOptions {
  const o: SearchOptions = { limit: 20 };
  if (editor !== "all") o.editor = editor;
  if (lazy) o.scopes = ["lazyvim"];
  return o;
}

function run(): void {
  const q = input.value;
  const has = q.trim().length > 0;
  field.classList.toggle("has", q.length > 0);
  view.render(has ? searcher.search(q, opts()) : [], has);
  markHot(q.trim().toLowerCase());
}

// Typing a single mnemonic letter highlights its action; Tab runs it.
let hot: string | null = null;
function markHot(q: string): void {
  const next = q.length === 1 && q in actions ? q : null;
  if (next === hot) return;
  document.querySelector(".mn-hot")?.classList.remove("mn-hot");
  hot = next;
  if (hot) document.querySelector(`[data-mnemonic="${hot}"]`)?.classList.add("mn-hot");
}

// The address bar stays clean while typing. A ?q= link is read once on load (it powers
// shared links and the Google sitelinks search box), then removed from the URL.
// "Copy link to this search" in the command menu builds a shareable link on demand.
function shareLink(): void {
  const u = new URL(location.origin + location.pathname);
  if (input.value.trim()) u.searchParams.set("q", input.value.trim());
  const done = () => toast(toastEl, "link copied ✓");
  if (navigator.clipboard) navigator.clipboard.writeText(u.toString()).then(done, () => toast(toastEl, "copy failed"));
  else done();
}

function copy(): void {
  const r = view.current();
  if (!r) return;
  const keys = r.entry.keys;
  const done = () => toast(toastEl, "yanked ✓ " + keys);
  if (navigator.clipboard) navigator.clipboard.writeText(keys).then(done, () => toast(toastEl, "copy failed"));
  else done();
}

function paintChips(): void {
  setChipText(chipEditor, editor);
  chipLazy.setAttribute("aria-pressed", String(lazy));
}
function setChipText(b: HTMLElement, text: string): void {
  // keep mnemonic decoration: leading mnemonic letter span + rest
  const k = b.dataset.mnemonic || "";
  b.textContent = "";
  const i = text.toLowerCase().indexOf(k);
  if (i < 0) { b.textContent = text; return; }
  const mn = document.createElement("span");
  mn.className = "mn";
  mn.textContent = text[i];
  b.append(text.slice(0, i), mn, text.slice(i + 1));
}

function cycleEditor(): void {
  editor = editors[(editors.indexOf(editor) + 1) % editors.length];
  store.set("editor", editor);
  paintChips();
  run();
}
function toggleLazy(): void {
  lazy = !lazy;
  store.set("lazy", lazy ? "1" : "0");
  paintChips();
  run();
}
function themePicker(): void { openPalette("colorscheme "); }

// Shift+Enter: open the selected command's lesson, or the full reference.
function learn(): void {
  const r = view.current();
  location.href = "/learn/#" + (r?.entry.lesson ?? "reference");
}

const help = $<HTMLDialogElement>("help");
function toggleHelp(): void {
  if (help.open) help.close();
  else help.showModal(); // native dialog: traps focus, Esc closes
}
help.addEventListener("close", () => input.focus());
help.addEventListener("click", (e) => { if (e.target === help) help.close(); });
$("hintHelp").addEventListener("click", toggleHelp);

chipEditor.addEventListener("click", cycleEditor);
chipLazy.addEventListener("click", toggleLazy);
$("hintTheme").addEventListener("click", themePicker);
$("hintPalette").addEventListener("click", () => openPalette());

const actions: Record<string, () => void> = {
  m: () => { location.href = "/learn/"; },
  t: themePicker,
  l: toggleLazy,
  e: cycleEditor,
  c: copy,
};

input.addEventListener("input", run);
input.addEventListener("focus", () => { field.classList.add("focus"); markHot(input.value.trim().toLowerCase()); });
input.addEventListener("blur", () => { field.classList.remove("focus"); markHot(""); });

input.addEventListener("keydown", (e) => {
  const k = e.key;
  if (k === "ArrowDown" || (e.ctrlKey && k === "n")) { e.preventDefault(); view.move(1); }
  else if (k === "ArrowUp" || (e.ctrlKey && k === "p")) { e.preventDefault(); view.move(-1); }
  else if (k === "Enter" && e.shiftKey) { e.preventDefault(); learn(); }
  else if (k === "Enter") { e.preventDefault(); copy(); }
  else if (k === "?" && !input.value) { e.preventDefault(); toggleHelp(); }
  else if (k === ":" && !input.value) { e.preventDefault(); openPalette("", true); }
  else if (k === "Tab" && hot) {
    e.preventDefault();
    const h = hot;
    pulse(document.querySelector(`[data-mnemonic="${h}"]`));
    actions[h](); // run before clearing: copy() needs the current selection
    input.value = ""; run();
  }
  else if (k === "Escape") {
    e.preventDefault();
    if (input.value) { input.value = ""; run(); } else input.blur();
  }
});

window.addEventListener("keydown", (e) => {
  if (e.target === input || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === "/") { e.preventDefault(); input.focus(); input.select(); }
  else if (e.key === "?") { e.preventDefault(); toggleHelp(); }
  else if (e.key === "Enter" && e.shiftKey && view.current()) { e.preventDefault(); learn(); }
  else if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); view.move(e.key === "ArrowDown" ? 1 : -1); }
  else if (e.key === "Enter" && view.current() && !(e.target instanceof HTMLButtonElement || e.target instanceof HTMLAnchorElement)) { e.preventDefault(); copy(); }
});

// palette commands are page-agnostic events
window.addEventListener("yankr:cmd", (e) => {
  const id = (e as CustomEvent<{ id: string }>).detail?.id;
  if (id === "lazy") toggleLazy();
  else if (id === "editor") cycleEditor();
  else if (id === "help") toggleHelp();
  else if (id === "share") shareLink();
});

registerMnemonics(actions, {
  // Letters always type while the search box is focused; Esc blurs to use mnemonics directly.
  isTyping: () => document.activeElement === input,
});

paintChips();
typewriter($("phText"), ["undo…", "delete line…", "find file…", "save and quit…"]);

const q0 = new URLSearchParams(location.search).get("q");
if (q0) { input.value = q0; history.replaceState(null, "", location.pathname); }
run();
input.focus();

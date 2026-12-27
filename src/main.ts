import "./styles.css";
import index from "./generated/index.json";
import { createSearcher } from "./search";
import { toolOf, type SearchIndex, type SearchOptions } from "./types";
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
const filtersEl = $("filters");
const cards = document.querySelector<HTMLElement>(".cards")!;

const store = {
  get(k: string): string | null { try { return localStorage.getItem("yankr:" + k); } catch { return null; } },
  set(k: string, v: string): void { try { localStorage.setItem("yankr:" + k, v); } catch { /* ignore */ } },
};

// Filter chips are data-driven; this only fixes their order. Nothing selected means all.
const ORDER = ["vim", "nvim", "lazyvim", "tmux", "emacs", "shell", "git"];
const LABELS: Record<string, string> = { lazyvim: "LazyVim", vim: "vi / Vim", nvim: "Neovim", emacs: "Emacs", shell: "Shell", git: "Git" };
const present = new Set(idx.entries.map(toolOf));
const tools = [...ORDER.filter((t) => present.has(t)), ...[...present].filter((t) => !ORDER.includes(t)).sort()];
const selected = new Set((store.get("tools") ?? "").split(",").filter((t) => tools.includes(t)));

const view = new ResultsView(
  $<HTMLUListElement>("results"), input, $("drop"), $("empty"), $("pill"),
  (i) => { view.select(i); copy(); },
);

function opts(): SearchOptions {
  return { limit: 20, tools: [...selected] };
}

function run(): void {
  const q = input.value;
  const has = q.trim().length > 0;
  field.classList.toggle("has", q.length > 0);
  cards.hidden = has;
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

function chip(label: string, tool: string | null, n: number): HTMLButtonElement {
  const b = document.createElement("button");
  b.type = "button";
  b.className = "chip";
  b.textContent = label;
  b.title = `Alt+${n}`;
  b.dataset.tool = tool ?? "";
  b.addEventListener("mousedown", (e) => e.preventDefault()); // keep typing in the search box
  b.addEventListener("click", () => toggleTool(tool));
  return b;
}
filtersEl.append(chip("All", null, 0), ...tools.map((t, i) => chip(LABELS[t] ?? t, t, i + 1)));

function paintChips(): void {
  for (const b of filtersEl.querySelectorAll<HTMLButtonElement>(".chip")) {
    const t = b.dataset.tool!;
    b.setAttribute("aria-pressed", String(t ? selected.has(t) : selected.size === 0));
  }
}

/** null clears the filter. */
function toggleTool(tool: string | null): void {
  if (tool === null) selected.clear();
  else if (!selected.delete(tool)) selected.add(tool);
  store.set("tools", [...selected].join(","));
  paintChips();
  run();
}
function themePicker(): void { openPalette("colorscheme "); }

// Shift+Enter: open the selected command's lesson, or the full reference.
function learn(): void {
  const r = view.current();
  const tool = r && r.entry.editor !== "vim" ? "?tool=" + r.entry.editor : "";
  location.href = "/learn/" + tool + "#" + (r?.entry.lesson ?? (tool ? "" : "reference"));
}

const help = $<HTMLDialogElement>("help");
function toggleHelp(): void {
  if (help.open) help.close();
  else help.showModal(); // native dialog: traps focus, Esc closes
}
help.addEventListener("close", () => input.focus());
help.addEventListener("click", (e) => { if (e.target === help) help.close(); });
$("hintHelp").addEventListener("click", toggleHelp);

$("hintTheme").addEventListener("click", themePicker);
$("hintPalette").addEventListener("click", () => openPalette());

const actions: Record<string, () => void> = {
  m: () => { location.href = "/learn/"; },
  t: themePicker,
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
  if (id === "all-tools") toggleTool(null);
  else if (id === "help") toggleHelp();
  else if (id === "share") shareLink();
});

// Alt+1..9 toggles a filter, Alt+0 shows all. e.code, because Option+digit types symbols on macOS.
window.addEventListener("keydown", (e) => {
  const m = e.altKey && !e.ctrlKey && !e.metaKey ? /^Digit(\d)$/.exec(e.code) : null;
  if (!m || help.open) return;
  const n = Number(m[1]);
  if (n > tools.length) return;
  e.preventDefault();
  toggleTool(n ? tools[n - 1] : null);
});

registerMnemonics(actions, {
  // Letters always type while the search box is focused; Esc blurs to use mnemonics directly.
  isTyping: () => document.activeElement === input,
});

paintChips();
typewriter($("phText"), ["undo…", "delete line…", "split pane…", "undo last commit…", "save and quit…"]);

const q0 = new URLSearchParams(location.search).get("q");
if (q0) { input.value = q0; history.replaceState(null, "", location.pathname); }
run();
input.focus();

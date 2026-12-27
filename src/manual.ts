import { marked } from "marked";
import indexData from "./generated/index.json";
import type { ClientEntry } from "./types";
import { humanKeys } from "./humanKeys";
import { initTheme } from "./themes";
import { mountPalette, openPalette } from "./palette";
import { mountTooltips } from "./tooltip";

initTheme();
mountPalette();
mountTooltips();

const all = import.meta.glob("./manual/*/*.md", {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>;

// One manual per tool, picked with ?tool=. Vim is the default (and what the build prerenders).
const NAMES: Record<string, string> = { vim: "Vim", tmux: "tmux", emacs: "Emacs", shell: "Shell", git: "Git" };
const asked = new URLSearchParams(location.search).get("tool") ?? "";
const tool = Object.hasOwn(NAMES, asked) ? asked : "vim";
const raw = Object.fromEntries(Object.entries(all).filter(([path]) => path.startsWith(`./manual/${tool}/`)));
const switcher = (): string =>
  `<nav class="manual-tools" aria-label="Manuals">` +
  Object.entries(NAMES)
    .map(([id, name]) => `<a href="/learn/${id === "vim" ? "" : "?tool=" + id}"${id === tool ? ' aria-current="page"' : ""}>${name}</a>`)
    .join("") +
  `</nav>`;

interface Lesson {
  slug: string;
  num: number;
  label: string;
  title: string;
}

const lessonSrc = Object.keys(raw)
  .sort()
  .map((path) => {
    const slug = path.split("/").pop()!.replace(/\.md$/, "");
    const md = raw[path];
    const num = parseInt(slug, 10);
    const title = (md.match(/^#\s+(.+)$/m)?.[1] ?? slug).trim();
    return { slug, num: Number.isNaN(num) ? 0 : num, title, html: marked.parse(md, { async: false }) as string };
  });

const lessons: Lesson[] = [
  ...lessonSrc.map((l) => ({ slug: l.slug, num: l.num, label: String(l.num), title: l.title })),
  { slug: "reference", num: -1, label: "≡", title: "All commands" },
];

const KEYISH = /^(<[^>]+>|[A-Za-z]-|:|\/|\?|\S{1,4}$|[a-z]+\{|.*[{}()\[\]"']$)/;

function chipKeys(root: HTMLElement): void {
  root.querySelectorAll("code").forEach((c) => {
    if (c.closest("pre")) return;
    const t = c.textContent ?? "";
    if (t.length <= 16 && KEYISH.test(t)) c.classList.add("kbd");
  });
}

const main = document.getElementById("manual")!;
const toc = document.getElementById("toc")!;
const help = document.getElementById("help")!;
const slPath = document.querySelector<HTMLElement>(".sl-path")!;
const slPos = document.querySelector<HTMLElement>(".sl-pos")!;
const slBar = document.querySelector<HTMLElement>(".sl-bar")!;

// Replaces any build-time prerendered content (scripts/seo-plugin.ts) with identical live markup.
// Lesson markdown is authored in-repo (trusted), so innerHTML is fine here.
main.innerHTML =
  `<header class="manual-head"><p class="eyebrow">yankr / learn</p>` +
  `<h1 class="manual-title">${NAMES[tool]}: the 20% that does 80%</h1>` +
  switcher() +
  `<p class="manual-sub">Short lessons, then every command. Model first, keys second. <kbd class="kbd">j</kbd>/<kbd class="kbd">k</kbd> scroll, <kbd class="kbd">n</kbd>/<kbd class="kbd">p</kbd> lesson, <kbd class="kbd">0</kbd>–<kbd class="kbd">9</kbd> jump, <kbd class="kbd">/</kbd> search, <kbd class="kbd">⌘K</kbd>/<kbd class="kbd">:</kbd> commands, <kbd class="kbd">?</kbd> help.</p></header>` +
  lessonSrc
    .map(
      (l) =>
        `<section class="lesson" id="${l.slug}" aria-labelledby="${l.slug}-h"><div class="lesson-num">${String(l.num).padStart(2, "0")}</div>${l.html.replace(
          /<h1>([\s\S]*?)<\/h1>/,
          `<h2 class="lesson-title" id="${l.slug}-h">$1</h2>`,
        )}</section>`,
    )
    .join("");
chipKeys(main);

// ---- generated reference (DOM built with textContent only) ----
function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls?: string, text?: string): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}

const SCOPES: [string, string][] = [["vim", "Vim"], ["nvim", "Neovim"], ["lazyvim", "LazyVim"], ["plugin", "Plugins"], ["tmux", "tmux"], ["emacs", "Emacs"], ["shell", "Shell"], ["git", "Git"]];
const MODES = ["normal", "insert", "visual", "operator", "command"];

function buildReference(): HTMLElement {
  const entries = (indexData as { entries: ClientEntry[] }).entries;
  const sec = el("section", "lesson reference");
  sec.id = "reference";
  sec.setAttribute("aria-labelledby", "reference-h");
  sec.append(el("div", "lesson-num", "≡"));
  const h = el("h2", "lesson-title", "All commands");
  h.id = "reference-h";
  sec.append(h);
  sec.append(el("p", undefined, `${entries.length} keybinds from the search index. Press f to filter.`));

  const filter = el("input", "ref-filter");
  filter.type = "search";
  filter.id = "ref-filter";
  filter.placeholder = "Filter commands  (f)";
  filter.setAttribute("aria-label", "Filter commands");
  filter.autocomplete = "off";
  filter.spellcheck = false;
  sec.append(filter);

  const rows: { tr: HTMLTableRowElement; text: string }[] = [];
  const groups: { box: HTMLElement; trs: HTMLTableRowElement[] }[] = [];

  for (const [scope, scopeName] of SCOPES) {
    const inScope = entries.filter((e) => (scope === "plugin" ? e.scope.startsWith("plugin:") : e.scope === scope));
    if (!inScope.length) continue;
    const scopeBox = el("div", "ref-scope");
    scopeBox.append(el("h3", "ref-scope-h", scopeName));
    const modes = [...MODES, ...new Set(inScope.map((e) => e.mode).filter((m) => !MODES.includes(m)))];
    const scopeTrs: HTMLTableRowElement[] = [];
    for (const mode of modes) {
      const list = inScope.filter((e) => e.mode === mode);
      if (!list.length) continue;
      const box = el("div", "ref-group");
      box.append(el("h4", undefined, mode));
      const table = el("table", "ref-table");
      const tbody = el("tbody");
      const trs: HTMLTableRowElement[] = [];
      for (const e of list) {
        const tr = el("tr");
        const kt = el("td", "ref-keys");
        const human = humanKeys(e.keys, e.editor);
        kt.append(el("code", "kbd", e.keys));
        if (human !== e.keys) kt.append(el("span", "ref-human", human));
        const tt = el("td", undefined, e.title);
        if (scope === "plugin") tt.append(el("span", "ref-plugin", e.scope.slice(7)));
        tr.append(kt, tt);
        tbody.append(tr);
        trs.push(tr);
        rows.push({ tr, text: `${e.keys} ${human} ${e.title} ${e.scope} ${e.mode}`.toLowerCase() });
      }
      table.append(tbody);
      box.append(table);
      scopeBox.append(box);
      groups.push({ box, trs });
      scopeTrs.push(...trs);
    }
    groups.push({ box: scopeBox, trs: scopeTrs });
    sec.append(scopeBox);
  }
  const empty = el("p", "ref-empty", "No matches.");
  empty.hidden = true;
  sec.append(empty);

  filter.addEventListener("input", () => {
    const words = filter.value.toLowerCase().split(/\s+/).filter(Boolean);
    let any = false;
    for (const r of rows) {
      const show = words.every((w) => r.text.includes(w));
      r.tr.hidden = !show;
      any ||= show;
    }
    for (const g of groups) g.box.hidden = g.trs.every((t) => t.hidden);
    empty.hidden = any;
  });
  filter.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      e.stopPropagation();
      filter.blur();
    }
  });
  return sec;
}
main.append(buildReference());
const refFilter = document.getElementById("ref-filter") as HTMLInputElement;

// ---- TOC ----
const tocHome = el("a", "toc-home", "yankr");
tocHome.href = "/";
tocHome.title = "Back to search (/)";
const ol = el("ol");
for (const l of lessons) {
  const li = el("li");
  const a = el("a");
  a.href = `#${l.slug}`;
  a.dataset.slug = l.slug;
  a.append(el("span", "toc-num", l.label), el("span", "toc-title", l.title));
  li.append(a);
  ol.append(li);
}
toc.replaceChildren(tocHome, ol); // replaces the build-time prerendered TOC

const sections = lessons.map((l) => document.getElementById(l.slug)!);
let active = 0;

function setActive(i: number): void {
  if (i < 0) return;
  active = i;
  const l = lessons[i];
  toc.querySelectorAll("a[data-slug]").forEach((a, j) => {
    a.classList.toggle("active", j === i);
    if (j === i) a.setAttribute("aria-current", "true");
    else a.removeAttribute("aria-current");
  });
  slPath.textContent = `learn/${l.slug}`;
  slPos.textContent = `${i + 1}/${lessons.length}`;
}

const io = new IntersectionObserver(
  (entries) => {
    for (const e of entries) {
      if (e.isIntersecting) setActive(sections.indexOf(e.target as HTMLElement));
    }
  },
  { rootMargin: "-20% 0px -70% 0px" },
);
sections.forEach((s) => io.observe(s));
setActive(0);

function updateBar(): void {
  const max = document.documentElement.scrollHeight - innerHeight;
  slBar.style.transform = `scaleX(${max > 0 ? Math.min(1, scrollY / max) : 0})`;
}
addEventListener("scroll", updateBar, { passive: true });
updateBar();

const reduce = matchMedia("(prefers-reduced-motion: reduce)");
const behavior = (): ScrollBehavior => (reduce.matches ? "auto" : "smooth");

function go(i: number): void {
  const idx = Math.max(0, Math.min(lessons.length - 1, i));
  sections[idx].scrollIntoView({ behavior: behavior(), block: "start" });
  history.replaceState(null, "", `#${lessons[idx].slug}`);
  setActive(idx);
}

// ---- help overlay ----
let helpReturn: HTMLElement | null = null;
function toggleHelp(open = help.hidden): void {
  if (open) {
    helpReturn = document.activeElement as HTMLElement | null;
    help.hidden = false;
    help.querySelector<HTMLElement>(".help-box")!.focus();
  } else {
    help.hidden = true;
    helpReturn?.focus?.();
  }
}
help.addEventListener("click", (e) => {
  if (e.target === help) toggleHelp(false);
});
addEventListener("yankr:cmd", (e) => {
  if ((e as CustomEvent<{ id: string }>).detail?.id === "help") toggleHelp(true);
});

let pendingG = 0;
addEventListener("keydown", (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  const k = e.key;
  if (!help.hidden) {
    if (k === "Escape" || k === "?" || k === "q") {
      e.preventDefault();
      toggleHelp(false);
    } else if (k === "Tab") e.preventDefault(); // keep focus inside the dialog
    return;
  }
  const t = e.target as HTMLElement | null;
  if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
  const half = innerHeight / 2;
  let handled = true;
  if (k === "j") scrollBy({ top: 60, behavior: behavior() });
  else if (k === "k") scrollBy({ top: -60, behavior: behavior() });
  else if (k === "d") scrollBy({ top: half, behavior: behavior() });
  else if (k === "u") scrollBy({ top: -half, behavior: behavior() });
  else if (k === "G") scrollTo({ top: document.documentElement.scrollHeight, behavior: behavior() });
  else if (k === "g") {
    const now = Date.now();
    if (now - pendingG < 500) {
      scrollTo({ top: 0, behavior: behavior() });
      pendingG = 0;
    } else pendingG = now;
  } else if (k === "n") go(active + 1);
  else if (k === "p") go(active - 1);
  else if (/^[0-9]$/.test(k)) {
    const i = lessons.findIndex((l) => l.num === +k);
    if (i >= 0) go(i);
  } else if (k === "f") {
    refFilter.scrollIntoView({ behavior: behavior(), block: "center" });
    refFilter.focus({ preventScroll: true });
  } else if (k === "?") toggleHelp(true);
  else if (k === "/" || k === "s") location.href = "/";
  else if (k === "t") openPalette("colorscheme ");
  else handled = false;
  if (k !== "g") pendingG = 0; // "g x g" must not count as gg
  if (handled) e.preventDefault();
});

if (location.hash) {
  const i = lessons.findIndex((l) => `#${l.slug}` === location.hash);
  if (i >= 0) requestAnimationFrame(() => go(i));
}

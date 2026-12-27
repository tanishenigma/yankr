import { humanKeys } from "./humanKeys";
// DOM rendering for the search page: fixed row pool, gooey selection pill, toast.
import type { SearchResult } from "./types";

export const POOL_SIZE = 20;

interface RowEls {
  li: HTMLLIElement;
  keys: HTMLElement;
  title: HTMLElement;
  sub: HTMLElement;
  learn: HTMLAnchorElement;
  mode: HTMLElement;
}

const MODE_TIPS: Record<string, [string, string]> = {
  normal: ["Normal mode", "The default mode, where keys are commands. Press Esc to get back to it from any other mode."],
  insert: ["Insert mode", "Keys type text. Enter it from normal mode with i, a or o, and leave with Esc."],
  visual: ["Visual mode", "Select text first, then act on it. Start with v (characters), V (lines) or Ctrl+v (blocks)."],
  command: ["Command-line mode", "Type a command after : and press Enter to run it, for example :wq to save and quit."],
  operator: ["Operator-pending", "Used right after an operator such as d, c or y. Combine it with a motion or text object, like diw."],
};

export class ResultsView {
  readonly rows: RowEls[] = [];
  results: SearchResult[] = [];
  selected = -1;
  private pill: HTMLElement;
  private pillY = -1;
  private stretchT = 0;
  private reduced = matchMedia("(prefers-reduced-motion: reduce)");

  constructor(
    private list: HTMLUListElement,
    private input: HTMLInputElement,
    private drop: HTMLElement,
    private empty: HTMLElement,
    pill: HTMLElement,
    onPick: (i: number) => void,
  ) {
    this.pill = pill;
    for (let i = 0; i < POOL_SIZE; i++) {
      const li = document.createElement("li");
      li.className = "row";
      li.id = "opt-" + i;
      li.setAttribute("role", "option");
      li.setAttribute("aria-selected", "false");
      li.style.setProperty("--i", String(i));
      li.hidden = true;
      const keys = el("span", "keys");
      const mid = el("span", "mid");
      const title = el("span", "title");
      const sub = el("span", "sub");
      mid.append(title, sub);
      const right = el("span", "right");
      const learn = el("a", "learn") as HTMLAnchorElement;
      learn.textContent = "⇧⏎ learn";
      learn.addEventListener("click", (e) => e.stopPropagation());
      // options must not contain focusable content (ARIA); keep it mouse-only
      learn.tabIndex = -1;
      learn.setAttribute("aria-hidden", "true");
      const mode = el("span", "mode");
      right.append(learn, mode);
      li.append(keys, mid, right);
      li.addEventListener("mousedown", (e) => e.preventDefault());
      li.addEventListener("click", () => onPick(i));
      list.appendChild(li);
      this.rows.push({ li, keys, title, sub, learn, mode });
    }
  }

  /** Synchronous paint: only textContent/attribute updates on pooled rows. */
  render(results: SearchResult[], hasQuery: boolean): void {
    const prevLen = this.results.length;
    this.results = results;
    const n = Math.min(results.length, POOL_SIZE);
    for (let i = 0; i < POOL_SIZE; i++) {
      const r = this.rows[i];
      if (i >= n) { if (!r.li.hidden) r.li.hidden = true; continue; }
      const e = results[i].entry;
      r.keys.textContent = e.keys;
      r.title.textContent = e.title;
      // human form ("Space f f", "Ctrl+f") helps people who don't read vim notation yet
      const h = humanKeys(e.keys, e.editor);
      r.sub.textContent = (h !== e.keys ? h + " · " : "") + (e.example ?? e.scope);
      const m = e.mode.toLowerCase();
      r.mode.textContent = m.toUpperCase();
      r.mode.dataset.m = m;
      r.mode.dataset.tip = MODE_TIPS[m]?.[0] ?? m + " mode";
      r.mode.dataset.tipBody = MODE_TIPS[m]?.[1] ?? "";
      if (e.tier === 1 && e.lesson) {
        r.learn.href = "/learn/#" + e.lesson;
        r.learn.classList.add("has");
      } else r.learn.classList.remove("has");
      r.li.hidden = false;
    }
    // stagger-in only when the list appears fresh (not on every keystroke)
    if (prevLen === 0 && n > 0) {
      for (let i = 0; i < n; i++) {
        const li = this.rows[i].li;
        li.classList.remove("in");
        void li.offsetWidth;
        li.classList.add("in");
      }
    }
    const open = n > 0 || hasQuery;
    this.drop.classList.toggle("open", open);
    this.input.setAttribute("aria-expanded", String(n > 0));
    this.empty.hidden = !(hasQuery && n === 0);
    this.select(n > 0 ? 0 : -1, true);
  }

  move(d: number): void {
    const n = Math.min(this.results.length, POOL_SIZE);
    if (!n) return;
    this.select((this.selected + d + n) % n);
  }

  select(i: number, instant = false): void {
    if (this.selected >= 0) this.rows[this.selected]?.li.setAttribute("aria-selected", "false");
    this.selected = i;
    if (i < 0) {
      this.input.removeAttribute("aria-activedescendant");
      this.pill.classList.remove("on");
      this.pillY = -1;
      return;
    }
    const li = this.rows[i].li;
    li.setAttribute("aria-selected", "true");
    this.input.setAttribute("aria-activedescendant", li.id);
    const y = li.offsetTop - 6; // ul padding offset vs .goo inset
    const h = li.offsetHeight;
    const p = this.pill;
    p.style.setProperty("--h", h + "px");
    const moving = !instant && this.pillY >= 0 && y !== this.pillY && !this.reduced.matches;
    if (!moving) {
      p.style.transition = "none";
      p.style.setProperty("--y", y + "px");
      p.style.setProperty("--s", "1");
      void p.offsetWidth;
      p.style.transition = "";
    } else {
      // stretch while travelling, then settle with spring
      p.style.setProperty("--y", y + "px");
      p.style.setProperty("--s", "1.35");
      clearTimeout(this.stretchT);
      this.stretchT = window.setTimeout(() => p.style.setProperty("--s", "1"), 110);
    }
    this.pillY = y;
    p.classList.add("on");
    li.scrollIntoView({ block: "nearest" });
  }

  current(): SearchResult | undefined {
    return this.selected >= 0 ? this.results[this.selected] : undefined;
  }
}

function el(tag: string, cls: string): HTMLElement {
  const e = document.createElement(tag);
  e.className = cls;
  return e;
}

let toastT = 0;
export function toast(node: HTMLElement, msg: string): void {
  node.textContent = msg;
  node.classList.add("on");
  clearTimeout(toastT);
  toastT = window.setTimeout(() => node.classList.remove("on"), 1400);
}

/** Typewriter placeholder cycling example queries. Returns stop(). */
export function typewriter(node: HTMLElement, words: string[]): () => void {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
    node.textContent = words[0];
    return () => {};
  }
  let w = 0, c = 0, del = false, t = 0, live = true;
  const tick = () => {
    if (!live) return;
    const word = words[w];
    c += del ? -1 : 1;
    node.textContent = word.slice(0, c);
    let wait = del ? 70 : 160;
    if (!del && c === word.length) { del = true; wait = 2600; }
    else if (del && c === 0) { del = false; w = (w + 1) % words.length; wait = 600; }
    t = window.setTimeout(tick, wait);
  };
  tick();
  return () => { live = false; clearTimeout(t); };
}

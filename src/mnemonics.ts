// Reusable vimium-style mnemonic keys. Elements with data-mnemonic="x" get
// their letter underlined; pressing the letter (when not typing) runs the action.

export interface MnemonicAction {
  run: () => void;
  /** Optional: when it returns false the key falls through (e.g. typing). */
  enabled?: () => boolean;
}
export type MnemonicMap = Record<string, MnemonicAction | (() => void)>;

export interface MnemonicOptions {
  /** True when keystrokes should go to a text field instead of mnemonics. */
  isTyping?: () => boolean;
  root?: ParentNode;
}

const OVERLAY_CLASS = "mn-show";

/** Wrap the mnemonic letter of each [data-mnemonic] element in <span class="mn">. */
export function decorateMnemonics(root: ParentNode = document): void {
  root.querySelectorAll<HTMLElement>("[data-mnemonic]").forEach((el) => {
    if (el.querySelector(".mn")) return;
    const k = (el.dataset.mnemonic || "").toLowerCase();
    if (!k) return;
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode() as Text | null; n; n = walker.nextNode() as Text | null) {
      const i = n.data.toLowerCase().indexOf(k);
      if (i < 0) continue;
      const rest = n.splitText(i);
      rest.splitText(1);
      const span = document.createElement("span");
      span.className = "mn";
      rest.replaceWith(span);
      span.appendChild(rest);
      return;
    }
    const span = document.createElement("span");
    span.className = "mn mn-pre";
    span.textContent = k;
    el.prepend(span);
  });
}

export function pulse(el: Element | null): void {
  if (!el) return;
  el.classList.remove("mn-pulse");
  void (el as HTMLElement).offsetWidth;
  el.classList.add("mn-pulse");
}

function defaultTyping(): boolean {
  const a = document.activeElement as HTMLInputElement | null;
  if (!a) return false;
  if (a.isContentEditable) return true;
  if (a.tagName === "TEXTAREA") return true;
  return a.tagName === "INPUT" && a.value.length > 0;
}

/** Register mnemonic actions. Returns an unregister function. */
export function registerMnemonics(map: MnemonicMap, opts: MnemonicOptions = {}): () => void {
  const root = opts.root ?? document;
  const isTyping = opts.isTyping ?? defaultTyping;
  decorateMnemonics(root);
  const html = document.documentElement;

  const onKey = (e: KeyboardEvent) => {
    if (e.key === "Alt") { html.classList.add(OVERLAY_CLASS); return; }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    // "?" is left to the page (search page opens its help dialog). Hold Alt for the overlay.
    if (e.key.length !== 1) return;
    const k = e.key.toLowerCase();
    const a = map[k];
    if (!a || isTyping()) return;
    const act = typeof a === "function" ? { run: a } : a;
    if (act.enabled && !act.enabled()) return;
    e.preventDefault();
    html.classList.remove(OVERLAY_CLASS);
    pulse(root.querySelector(`[data-mnemonic="${k}"]`));
    act.run();
  };
  const onUp = (e: KeyboardEvent) => { if (e.key === "Alt") html.classList.remove(OVERLAY_CLASS); };
  const onBlur = () => html.classList.remove(OVERLAY_CLASS);
  window.addEventListener("keydown", onKey);
  window.addEventListener("keyup", onUp);
  window.addEventListener("blur", onBlur);
  return () => {
    window.removeEventListener("keydown", onKey);
    window.removeEventListener("keyup", onUp);
    window.removeEventListener("blur", onBlur);
  };
}

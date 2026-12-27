// Turn vim key notation into a human-readable form: "<C-f>" -> "Ctrl+f", "<leader>ff" -> "Space f f".

const NAMED: Record<string, string> = {
  leader: "Space", space: "Space", cr: "Enter", enter: "Enter", return: "Enter",
  esc: "Esc", tab: "Tab", bs: "Backspace", del: "Delete", up: "Up", down: "Down",
  left: "Left", right: "Right", lt: "<", bar: "|", bslash: "\\", localleader: "LocalLeader",
};
const MODS: Record<string, string> = { c: "Ctrl", s: "Shift", a: "Alt", m: "Alt", d: "Cmd" };

function bracket(inner: string): string {
  const parts = inner.split("-");
  if (parts.length > 1 && parts.slice(0, -1).every((p) => MODS[p.toLowerCase()])) {
    const key = parts[parts.length - 1] || "-";
    const mods = parts.slice(0, -1).map((p) => MODS[p.toLowerCase()]);
    return [...mods, NAMED[key.toLowerCase()] ?? key].join("+");
  }
  return NAMED[inner.toLowerCase()] ?? inner;
}

/** Human-readable form of a vim key sequence. `:commands` are returned unchanged. */
export function humanKeys(keys: string, editor = "vim"): string {
  const s = keys.trim();
  // Emacs, tmux and shell write chords as "C-x" / "M-x"; other tools are already readable.
  if (editor === "emacs" || editor === "tmux" || editor === "shell") {
    return s.replace(/(^| )((?:(?:C|M|S)-)+)(\S+)/g, (_, sp: string, mods: string, key: string) =>
      sp + mods.split("-").filter(Boolean).map((m) => MODS[m.toLowerCase()] + "+").join("") + (key === "SPC" ? "Space" : key));
  }
  if (editor !== "vim") return s;
  if (s.startsWith(":")) return s;
  const out: string[] = [];
  for (let i = 0; i < s.length; ) {
    if (s[i] === "<") {
      const end = s.indexOf(">", i + 1);
      if (end > i + 1 && !/\s/.test(s.slice(i + 1, end))) {
        out.push(bracket(s.slice(i + 1, end)));
        i = end + 1;
        continue;
      }
    }
    const ch = s[i++];
    if (ch === " ") continue;
    out.push(/[A-Z]/.test(ch) ? `Shift+${ch.toLowerCase()}` : ch);
  }
  return out.join(" ");
}

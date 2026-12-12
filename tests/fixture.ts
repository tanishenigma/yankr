import type { CommandEntry } from "../src/types";
import { buildIndex } from "../scripts/index-builder";

type E = [id: string, keys: string, mode: string, title: string, intents: string[], tier: 1 | 2 | 3, pop: number, scope?: string];

const raw: E[] = [
  ["undo", "u", "normal", "Undo", ["undo", "undo last change", "revert change", "go back a change"], 1, 100],
  ["redo", "<C-r>", "normal", "Redo", ["redo", "redo change", "undo the undo"], 1, 95],
  ["undo-line", "U", "normal", "Undo line", ["undo all changes on line", "restore line"], 3, 20],
  ["delete-line", "dd", "normal", "Delete line", ["delete line", "delete current line", "cut line"], 1, 98],
  ["delete-char", "x", "normal", "Delete character", ["delete character", "delete char under cursor"], 1, 90],
  ["delete-word", "dw", "normal", "Delete word", ["delete word", "delete to next word"], 1, 85],
  ["delete-to-eol", "D", "normal", "Delete to end of line", ["delete to end of line", "delete rest of line"], 2, 70],
  ["change-inner-word", "ciw", "normal", "Change inner word", ["change word", "replace word", "change inside word"], 1, 88],
  ["change-line", "cc", "normal", "Change line", ["change line", "replace whole line"], 2, 60],
  ["yank-line", "yy", "normal", "Yank line", ["copy line", "yank line", "duplicate line"], 1, 96],
  ["yank-word", "yiw", "normal", "Yank word", ["copy word", "yank word"], 2, 65],
  ["paste-after", "p", "normal", "Paste after", ["paste", "put after cursor"], 1, 97],
  ["paste-before", "P", "normal", "Paste before", ["paste before cursor", "put before"], 2, 70],
  ["save", ":w", "command", "Save file", ["save", "write file", "save file"], 1, 99],
  ["save-quit", ":wq", "command", "Save and quit", ["save and quit", "write and exit", "save and close"], 1, 94],
  ["quit", ":q", "command", "Quit", ["quit", "exit", "close window"], 1, 93],
  ["force-quit", ":q!", "command", "Quit without saving", ["quit without saving", "discard changes and exit", "force quit"], 1, 90],
  ["goto-top", "gg", "normal", "Go to first line", ["go to top", "beginning of file", "first line", "jump to start of file"], 1, 92],
  ["goto-bottom", "G", "normal", "Go to last line", ["go to bottom", "end of file", "last line"], 1, 91],
  ["line-start", "0", "normal", "Start of line", ["beginning of line", "start of line"], 1, 85],
  ["line-end", "$", "normal", "End of line", ["end of line", "jump to line end"], 1, 86],
  ["word-forward", "w", "normal", "Next word", ["next word", "move forward word"], 1, 89],
  ["word-back", "b", "normal", "Previous word", ["previous word", "move back word"], 1, 87],
  ["search-forward", "/", "normal", "Search forward", ["search", "find text", "search forward"], 1, 95],
  ["search-next", "n", "normal", "Next match", ["next match", "next search result"], 1, 84],
  ["replace-all", ":%s/old/new/g", "command", "Substitute all", ["replace all", "find and replace", "substitute text"], 2, 80],
  ["insert", "i", "normal", "Insert before cursor", ["insert", "insert mode", "start typing"], 1, 99],
  ["append-line", "A", "normal", "Append at end of line", ["append at end of line", "insert at line end"], 1, 80],
  ["open-below", "o", "normal", "Open line below", ["new line below", "open line below"], 1, 85],
  ["visual", "v", "normal", "Visual mode", ["select text", "visual mode", "start selection"], 1, 88],
  ["visual-line", "V", "normal", "Visual line", ["select line", "visual line mode"], 1, 82],
  ["indent", ">>", "normal", "Indent line", ["indent line", "shift right"], 2, 60],
  ["join-lines", "J", "normal", "Join lines", ["join lines", "merge lines"], 2, 55],
  ["repeat", ".", "normal", "Repeat last change", ["repeat last change", "do again"], 1, 83],
  ["split-vertical", ":vsplit", "command", "Vertical split", ["split window vertically", "vertical split"], 2, 60],
  ["window-next", "<C-w>w", "normal", "Next window", ["next window", "switch window"], 2, 62],
  ["find-files", "<leader>ff", "normal", "Find files", ["find file", "open file by name", "fuzzy file search"], 1, 90, "lazyvim"],
  ["live-grep", "<leader>sg", "normal", "Live grep", ["grep project", "search in files", "find text in project"], 1, 85, "lazyvim"],
  ["file-explorer", "<leader>e", "normal", "File explorer", ["file explorer", "file tree", "browse files"], 1, 84, "lazyvim"],
  ["comment-line", "gcc", "normal", "Toggle comment", ["comment line", "toggle comment"], 2, 75, "nvim"],
  ["exit-insert", "<Esc>", "insert", "Exit insert mode", ["exit insert mode", "back to normal mode"], 1, 100],
  ["emacs-undo", "C-/", "global", "Undo", ["undo", "revert change"], 1, 90, "emacs"],
];

export const fixtureEntries: CommandEntry[] = raw.map(([id, keys, mode, title, intents, tier, popularity, scope]) => ({
  id,
  editor: scope === "emacs" ? "emacs" : "vim",
  keys,
  mode,
  scope: scope ?? "vim",
  title,
  intents,
  tier,
  popularity,
}));

export const fixtureSynonyms = [
  ["delete", "remove", "erase", "kill"],
  ["copy", "yank", "duplicate"],
  ["save", "write", "store"],
  ["quit", "exit", "close", "leave"],
  ["find", "search", "locate", "look"],
  ["top", "beginning", "start", "first"],
  ["file", "document", "buffer"],
];

export const fixture = buildIndex(fixtureEntries, fixtureSynonyms);

/** Golden queries on the fixture: [query, expected keys, must be within top N]. */
export const golden: [q: string, keys: string, topN: number][] = [
  ["undo", "u", 1],
  ["redo", "<C-r>", 1],
  ["delete line", "dd", 1],
  ["delte line", "dd", 1],
  ["remove line", "dd", 1],
  ["save and quit", ":wq", 3],
  ["find file", "<leader>ff", 3],
  ["dd", "dd", 1],
  ["<c-r>", "<C-r>", 1],
  ["<C-R>", "<C-r>", 1],
  [":wq", ":wq", 1],
  ["ciw", "ciw", 1],
  ["space ff", "<leader>ff", 1],
  ["sav", ":w", 3],
  ["copy line", "yy", 1],
  ["go to top", "gg", 1],
  ["beginning of file", "gg", 1],
  ["paste", "p", 1],
  ["quit without saving", ":q!", 1],
  ["serach", "/", 3],
  ["exit insert", "<Esc>", 1],
];

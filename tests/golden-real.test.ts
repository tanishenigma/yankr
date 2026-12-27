import { describe, expect, it } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { createSearcher } from "../src/search";
import type { SearchIndex } from "../src/types";

const path = new URL("../src/generated/index.json", import.meta.url);
const index: SearchIndex | null = existsSync(path) ? JSON.parse(readFileSync(path, "utf8")) : null;

// [query, acceptable keys (any of), top N]
const cases: [string, string[], number][] = [
  ["undo", ["u"], 3],
  ["redo", ["<C-r>"], 3],
  ["delete line", ["dd"], 3],
  ["delte line", ["dd"], 3],
  ["remove line", ["dd"], 3],
  ["copy line", ["yy"], 3],
  ["paste", ["p"], 3],
  ["save", [":w"], 3],
  ["save and quit", [":wq", ":x", "ZZ"], 3],
  ["quit", [":q"], 3],
  ["quit without saving", [":q!", "ZQ"], 3],
  ["go to top", ["gg"], 3],
  ["beginning of file", ["gg"], 3],
  ["end of file", ["G"], 3],
  ["start of line", ["0", "^"], 3],
  ["end of line", ["$"], 3],
  ["next word", ["w"], 3],
  ["previous word", ["b"], 3],
  ["search", ["/"], 3],
  ["next match", ["n"], 3],
  ["find and replace", [":%s/old/new/g", ":%s/foo/bar/g", ":s"], 3],
  ["insert mode", ["i"], 3],
  ["append end of line", ["A"], 3],
  ["new line below", ["o"], 3],
  ["visual mode", ["v"], 3],
  ["select line", ["V"], 3],
  ["change word", ["ciw", "cw"], 3],
  ["delete word", ["dw", "daw", "diw"], 3],
  ["delete character", ["x"], 3],
  ["repeat last change", ["."], 3],
  ["join lines", ["J"], 3],
  ["indent", [">>"], 3],
  ["find file", ["<leader>ff", "<leader><space>"], 3],
  ["file explorer", ["<leader>e"], 3],
  ["grep project", ["<leader>/", "<leader>sg"], 3],
  ["comment line", ["gcc"], 3],
  ["dd", ["dd"], 1],
  ["<c-r>", ["<C-r>"], 1],
  [":wq", [":wq"], 1],
  ["ciw", ["ciw"], 1],
];

describe.skipIf(!index)("golden queries on generated index", () => {
  const s = createSearcher(index!);
  const present = new Set(index?.entries.filter((e) => e.editor === "vim").map((e) => e.keys));
  for (const [q, keys, n] of cases)
    // Skip cases whose target command is not in the data yet (data is authored separately).
    it.skipIf(!keys.some((k) => present.has(k)))(`"${q}" -> ${keys.join("|")} in top ${n}`, () => {
      const top = s.search(q, { editor: "vim" }).slice(0, n).map((r) => r.entry.keys);
      expect(top.some((k) => keys.includes(k)), `got ${JSON.stringify(top)}`).toBe(true);
    });
  const toolCases: [string, string, string][] = [
    ["tmux", "split pane vertically", "C-b %"],
    ["tmux", "detach", "C-b d"],
    ["emacs", "save file", "C-x C-s"],
    ["emacs", "C-x C-c", "C-x C-c"],
    ["shell", "search history", "C-r"],
    ["git", "undo last commit", "git reset --soft HEAD~1"],
  ];
  for (const [editor, q, keys] of toolCases)
    it(`${editor}: "${q}" -> ${keys} in top 3`, () => {
      expect(s.search(q, { editor }).slice(0, 3).map((r) => r.entry.keys)).toContain(keys);
    });
  it("tools filter matches any selected tool", () => {
    const got = new Set(s.search("split", { tools: ["tmux", "emacs"], limit: 50 }).map((r) => r.entry.editor));
    expect([...got].sort()).toEqual(["emacs", "tmux"]);
  });
  it("10k queries mean < 0.2ms", () => {
    const qs = cases.map((c) => c[0]);
    for (let i = 0; i < 1000; i++) s.search(qs[i % qs.length]);
    const t0 = performance.now();
    for (let i = 0; i < 10000; i++) s.search(qs[i % qs.length]);
    const mean = (performance.now() - t0) / 10000;
    console.log(`real index (${index!.entries.length} entries) mean ${(mean * 1000).toFixed(1)} µs/query`);
    expect(mean).toBeLessThan(0.2);
  });
});

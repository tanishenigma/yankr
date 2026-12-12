import { describe, it, expect } from "vitest";
import { buildIndex } from "../scripts/index-builder";
import { createSearcher } from "../src/search";
import type { CommandEntry } from "../src/types";

const e = (id: string, keys: string, title: string, intents: string[], tier: 1 | 2 | 3 = 2, popularity = 50): CommandEntry =>
  ({ id, editor: "vim", keys, mode: "normal", scope: "lazyvim", title, intents, tier, popularity });

const idx = buildIndex([
  e("colors", "<leader>uC", "Colorschemes", ["pick colorscheme", "change theme", "switch color scheme"]),
  e("lazygit", "<leader>gg", "Lazygit", ["open lazygit", "git ui", "git client"]),
  e("undo", "u", "Undo", ["undo", "revert change"], 1, 100),
  e("hover", "K", "Hover documentation", ["show docs", "hover docs"]),
]);
const s = createSearcher(idx);
const top = (q: string) => s.search(q).map((r) => r.entry.id);

describe("fuzzy search", () => {
  it("matches inside a word", () => expect(top("scheme")[0]).toBe("colors"));
  it("matches letters in order", () => expect(top("lzygt")[0]).toBe("lazygit"));
  it("matches a partial of a phrase", () => expect(top("hvr doc")).toContain("hover"));
  it("still returns nothing for gibberish", () => expect(top("qzxjkw")).toEqual([]));
  it("keeps exact hits first", () => expect(top("undo")[0]).toBe("undo"));
});

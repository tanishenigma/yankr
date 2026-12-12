import { describe, expect, it } from "vitest";
import { createSearcher } from "../src/search";
import { fixture, golden } from "./fixture";

const s = createSearcher(fixture);
const keysOf = (q: string, opts = {}) => s.search(q, opts).map((r) => r.entry.keys);


describe("golden queries", () => {
  for (const [q, keys, n] of golden)
    it(`"${q}" -> ${keys} in top ${n}`, () => {
      expect(keysOf(q).slice(0, n)).toContain(keys);
    });
});

describe("filters & edge cases", () => {
  it("editor filter", () => {
    expect(keysOf("undo", { editor: "emacs" })).toEqual(["C-/"]);
    expect(keysOf("undo", { editor: "vim" })[0]).toBe("u");
  });
  it("scope filter", () => {
    const r = s.search("file", { scopes: ["lazyvim"] });
    expect(r.length).toBeGreaterThan(0);
    expect(r.every((x) => x.entry.scope === "lazyvim")).toBe(true);
  });
  it("mode filter", () => {
    const r = s.search("quit", { modes: ["command"] });
    expect(r.length).toBeGreaterThan(0);
    expect(r.every((x) => x.entry.mode === "command")).toBe(true);
  });
  it("limit", () => {
    expect(s.search("line", { limit: 3 })).toHaveLength(3);
  });
  it("empty query returns tier-1 by popularity", () => {
    const r = s.search("   ", { limit: 5 });
    expect(r).toHaveLength(5);
    expect(r.every((x) => x.entry.tier === 1)).toBe(true);
    const pops = r.map((x) => x.entry.popularity);
    expect([...pops].sort((a, b) => b - a)).toEqual(pops);
  });
  it("gibberish returns nothing", () => {
    expect(s.search("zzzqqq")).toEqual([]);
  });
  it("repeated queries are stable (buffers reset)", () => {
    const a = keysOf("delete line");
    keysOf("save");
    expect(keysOf("delete line")).toEqual(a);
  });
  it("scores sorted desc", () => {
    const sc = s.search("line").map((r) => r.score);
    expect([...sc].sort((a, b) => b - a)).toEqual(sc);
  });
});

describe("performance", () => {
  it("10k queries mean < 0.2ms", () => {
    const qs = golden.map((g) => g[0]);
    for (let i = 0; i < 1000; i++) s.search(qs[i % qs.length]);
    const n = 10000;
    const t0 = performance.now();
    for (let i = 0; i < n; i++) s.search(qs[i % qs.length]);
    const mean = (performance.now() - t0) / n;
    console.log(`fixture mean ${(mean * 1000).toFixed(1)} µs/query`);
    expect(mean).toBeLessThan(0.2);
  });
});

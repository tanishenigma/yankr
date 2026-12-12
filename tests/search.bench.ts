// Vitest 5 benchmark API: benchmarks are registered via the test context's `bench`.
import { test } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { createSearcher } from "../src/search";
import { fixture, golden } from "./fixture";
import type { SearchIndex } from "../src/types";

const qs = golden.map((g) => g[0]);
const fx = createSearcher(fixture);
const p = new URL("../src/generated/index.json", import.meta.url);
const real = existsSync(p) ? createSearcher(JSON.parse(readFileSync(p, "utf8")) as SearchIndex) : null;

test("search: all golden queries", async ({ bench }) => {
  const fixtureBench = bench("fixture", () => {
    for (const q of qs) fx.search(q);
  });
  if (real)
    await bench.compare(
      fixtureBench,
      bench("real index", () => {
        for (const q of qs) real.search(q);
      }),
    );
  else await fixtureBench.run();
});

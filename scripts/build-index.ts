import { readdirSync, readFileSync, existsSync, mkdirSync, writeFileSync, statSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";
import { parse } from "yaml";
import { fileSchema, synonymsSchema } from "./schema";
import { buildIndex } from "./index-builder";
import type { CommandEntry } from "../src/types";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dataDir = join(root, "data");
const outFile = join(root, "src/generated/index.json");

const entries: CommandEntry[] = [];
const seen = new Map<string, string>();
let errors = 0;

if (existsSync(dataDir)) {
  for (const editor of readdirSync(dataDir).sort()) {
    const dir = join(dataDir, editor);
    if (!statSync(dir).isDirectory()) continue;
    for (const f of readdirSync(dir).filter((f) => /\.ya?ml$/.test(f)).sort()) {
      const file = join(dir, f);
      const res = fileSchema.safeParse(parse(readFileSync(file, "utf8")) ?? []);
      if (!res.success) {
        console.error(`✗ ${file}:\n${res.error.message}`);
        errors++;
        continue;
      }
      for (const e of res.data) {
        const entry = { ...e, editor: e.editor ?? editor } as CommandEntry;
        const key = `${entry.editor}/${entry.id}`;
        if (seen.has(key)) {
          console.error(`✗ duplicate id ${key} in ${file} (also in ${seen.get(key)})`);
          errors++;
        }
        seen.set(key, file);
        entries.push(entry);
      }
    }
  }
}

for (const e of entries)
  for (const r of e.related ?? [])
    if (!seen.has(`${e.editor}/${r}`)) console.warn(`⚠ ${e.editor}/${e.id}: related "${r}" not found`);

let groups: string[][] = [];
const synFile = join(dataDir, "synonyms.yaml");
if (existsSync(synFile)) {
  const res = synonymsSchema.safeParse(parse(readFileSync(synFile, "utf8")) ?? []);
  if (!res.success) {
    console.error(`✗ ${synFile}:\n${res.error.message}`);
    errors++;
  } else groups = res.data;
}

if (errors) {
  console.error(`\n${errors} error(s); index not written.`);
  process.exit(1);
}

const index = buildIndex(entries, groups);
// trigrams + phrases are rebuilt client-side in createSearcher (cheaper than shipping them)
const { trigrams: _t, phrases: _p, ...shipped } = index;
const json = JSON.stringify(shipped);
mkdirSync(dirname(outFile), { recursive: true });
if (index.entries.length === 0) {
  console.error(`build-index: no entries found under ${dataDir}; refusing to write an empty index`);
  process.exit(1);
}
writeFileSync(outFile, json);
console.log(
  `index: ${index.entries.length} entries, ${Object.keys(index.tokens).length} tokens, ` +
    `${Object.keys(index.keysExact).length} keys, ${json.length} bytes, ${gzipSync(json).length} gzip bytes`,
);

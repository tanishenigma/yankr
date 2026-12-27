// Shared contract between data, build script, search engine and UI.
// Adding a new editor (emacs, helix, ...) = new folder data/<editor>/ — no code change.

/** Source entry as authored in data/<editor>/*.yaml */
export interface CommandEntry {
  id: string; // unique per editor, kebab-case
  editor: string; // "vim" | "emacs" | ... (filled from folder name if omitted)
  keys: string; // display keybind, e.g. "u", "<C-r>", ":wq", "<leader>ff"
  mode: string; // editor-specific mode vocabulary (vim: normal|insert|visual|command|operator)
  scope: string; // sub-scope inside editor (vim: vim|nvim|lazyvim|plugin:<name>)
  title: string; // short human title
  intents: string[]; // editor-neutral phrases a user might type ("undo", "go back")
  tier: 1 | 2 | 3; // 1 = core 20%, 2 = common, 3 = advanced
  popularity: number; // 0..100
  related?: string[]; // ids
  example?: string;
  lesson?: string; // manual lesson slug for tier-1 entries, e.g. "05-undo-redo"
}

/** Display-only entry shipped to the client (same shape, kept separate for evolution). */
export type ClientEntry = CommandEntry;

/** Field weights used when indexing tokens. */
export const FIELD = { intent: 3, title: 2, keys: 1.5 } as const;

/**
 * Compact index shipped to the client as src/generated/index.json.
 *  - tokens: token -> flat array [entryIdx, weight, entryIdx, weight, ...]
 *  - keysExact: normalized keys string -> entry indices (reverse lookup "dd" -> delete line)
 *  - trigrams: trigram -> list of tokens containing it (for typo tolerance)
 *  - synonyms: token -> list of equivalent tokens (already normalized)
 *  - phrases: whole intent phrase (normalized) -> entry indices
 */
export interface SearchIndex {
  version: 1;
  entries: ClientEntry[];
  tokens: Record<string, number[]>;
  keysExact: Record<string, number[]>;
  /** optional in the shipped JSON: rebuilt from `tokens` at load (saves ~13 KB gzip) */
  trigrams?: Record<string, string[]>;
  synonyms: Record<string, string[]>;
  /** tokenized intent phrase (tokens joined by space) -> entry indices; exact phrase = strong boost.
   *  Optional in the shipped JSON: rebuilt from entries' intents at load (saves ~10 KB gzip). */
  phrases?: Record<string, number[]>;
}

/** The filter chip an entry belongs to: its editor, except that LazyVim and Neovim (with its plugins) have their own. */
export const toolOf = (e: ClientEntry): string => 
  e.scope === "lazyvim" ? "lazyvim" : e.scope === "nvim" || e.scope.startsWith("plugin:") ? "nvim" : e.editor;

export interface SearchResult {
  idx: number;
  entry: ClientEntry;
  score: number;
}

export interface SearchOptions {
  editor?: string; // filter
  scopes?: string[]; // filter
  modes?: string[]; // filter
  tools?: string[]; // filter, any of; see toolOf()
  limit?: number; // default 20
}

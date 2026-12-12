<p align="center">
  <img src="public/favicon.svg" alt="yankr logo" width="88" height="88">
</p>

<h1 align="center">yankr</h1>

<p align="center">
  Find any Vim, Neovim or LazyVim keybind instantly.<br>
  Fuzzy search, a short manual, practice drills and a typing test, all in a static site.
</p>

<p align="center">
  <img src="public/og.png" alt="yankr preview" width="720">
</p>

## What it does

Type what you want to do ("undo", "delete line", "find file") and yankr shows the keybind, easiest and most common first. Typos and half-remembered words still work.

- **Search**: about 400 commands from Vim, Neovim, LazyVim and a few common plugins. Results update on every keystroke, with no network request. Typing `lzygt` finds Lazygit, and typing `dd` tells you what `dd` does.
- **Manual** (`/learn/`): short lessons on the 20% of Vim that does 80% of the work, followed by a full reference of every command. It starts with a lesson on how to read notation such as `<leader>` and `<C-f>`.
- **Practice** (`/practice/`): drills in a real Vim editor in the browser (CodeMirror with Vim keybindings). Each drill has a target text and a keystroke par.
- **Typing test** (`/type/`): timed or word-count tests in English, code or Vim keybinds.
- **Command menu**: press `Cmd/Ctrl+K` or `:` to jump between pages or switch colorscheme with a live preview.
- **38 colorschemes**: Catppuccin, Tokyo Night, Gruvbox, Nord, Rosé Pine, Kanagawa, Dracula, Vercel and more, in light and dark.
- **Keyboard first**: the whole site works without a mouse. Press `?` on any page for the key list.
- There is also an easter egg for people who finally manage to quit Vim.

## How it stays fast

There is no backend and no runtime model. The command data is plain YAML. At build time it is turned into a compact index (an inverted index plus synonyms and intent phrases), and the browser searches that index synchronously on every keystroke.

On the current data, a search takes about 3 µs on average and about 13 µs at the 99th percentile. The search page downloads about 37 KB of JavaScript and data, compressed. The Vim editor used for practice (about 150 KB compressed) loads only on the practice page.

Ranking works like this: how well the words match decides the order, and "easy" and "popular" only nudge it. Exact matches beat synonyms, synonyms beat prefix matches, and typo and fuzzy matches come last.

## Run it

```sh
npm install
npm run dev        # builds the index, then starts Vite
```

| Command | What it does |
| --- | --- |
| `npm run dev` | Build the search index and start the dev server |
| `npm run build` | Build the index, type-check and make the production build in `dist/` |
| `npm test` | Run the search tests, including the expected-answer queries |
| `npm run bench` | Run the search benchmark |
| `npm run index` | Rebuild only `src/generated/index.json` |

The production build also prerenders the manual and the command reference into the HTML for search engines, and writes `sitemap.xml` and `robots.txt`. The site address lives in one place, `src/site.ts`.

## Project layout

```
data/<editor>/*.yaml   command data, one folder per editor
data/synonyms.yaml     groups of words that mean the same thing
scripts/               index builder, schema and the SEO plugin
src/search.ts          the search engine
src/tokenize.ts        tokenizer shared by build and runtime
src/manual/<editor>/   manual lessons in Markdown
src/themes.css         colorscheme tokens
learn/ practice/ type/ saved/   the other pages
tests/                 search tests and benchmark
```

## Adding or fixing commands

Each command is one YAML entry:

```yaml
- id: undo
  editor: vim
  keys: "u"
  mode: normal
  scope: vim
  title: "Undo"
  intents: ["undo", "revert change", "go back", "oops"]
  tier: 1
  popularity: 100
```

`intents` are the plain-English phrases people might type. They carry most of the search quality, so add a few good ones. `tier` 1 marks the essential commands, and tier 1 entries can link to a manual lesson with `lesson`. The build fails if an entry doesn't match the schema in `scripts/schema.ts`.

To add another editor, add a `data/<editor>/` folder. The manual page currently loads lessons only from `src/manual/vim/`, so a new editor also needs a small change in `src/manual.ts`.

## Known gaps

- The LazyVim keybinds were written from memory and have not been checked against lazyvim.org yet. If you spot a wrong one, please open an issue or fix the YAML.
- Practice has no drills for lesson 8 (windows and buffers) yet.

## License

No license has been added yet.

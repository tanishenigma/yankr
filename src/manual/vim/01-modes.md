# Modes

**Why:** Vim keys mean different things in different modes. Know where you are and every other lesson clicks.

| Key | Does |
| --- | --- |
| `Esc` | Back to Normal mode (home base) |
| `i` / `a` | Insert before / after cursor |
| `I` / `A` | Insert at line start / end |
| `o` / `O` | Open new line below / above |
| `v` / `V` / `<C-v>` | Visual char / line / block |
| `:` | Command-line mode |
| `:w` / `:q` / `:wq` | Write / quit / both |
| `:q!` | Quit, discard changes |

> **Key insight:** Normal mode is the default, not Insert. You *visit* Insert mode to type, then hit `Esc` right away. Think of Normal mode as the editing language, and Insert mode as dictation.

### Try it

1. Open a file, press `A`, type ` // done`, then `Esc`.
2. Press `o`, type a new line, `Esc`. Press `O`, type a line above, `Esc`.
3. Save with `:w`, then leave with `:q`.
4. Make a change and quit without saving: `:q!`.

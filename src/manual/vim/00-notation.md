# Reading the keys

**Why:** Keybinds are written in Vim notation. Learn to read it once and every table on this site makes sense.

| Written | Press |
| --- | --- |
| `<leader>` | Your prefix key. In LazyVim it is **Space** |
| `<leader>ff` | Space, then `f`, then `f` |
| `<C-f>` | Ctrl+f |
| `<S-h>` | Shift+h |
| `<A-j>` / `<M-j>` | Alt+j (Option on macOS) |
| `<CR>` | Enter |
| `<Esc>` / `<Tab>` / `<BS>` | Escape / Tab / Backspace |
| `G` | Uppercase = Shift: Shift+g |
| `gg` / `dd` | Keys one after another, not together |
| `:w` | `:` opens the command line; finish with Enter |
| `{motion}` `{char}` `{n}` | Placeholders: any motion, any character, a count |

### Modes

- **NORMAL**: home base. Keys are commands.
- **INSERT**: keys type text. `Esc` leaves.
- **VISUAL**: keys extend a selection.
- **COMMAND**: typing after `:` at the bottom line.
- **OPERATOR-pending**: after `d`, `c` or `y`, Vim waits for a `{motion}`.

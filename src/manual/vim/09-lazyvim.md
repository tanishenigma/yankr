# LazyVim

**Why:** LazyVim turns Neovim into an IDE with sane defaults. Learn the leader menu and discover the rest.

| Key | Does |
| --- | --- |
| `<leader>` | `Space`. Pause after it: which-key shows every option |
| `<leader><space>` / `<leader>ff` | Find files (root dir) |
| `<leader>/` | Grep across project |
| `<leader>e` | File explorer |
| `<S-h>` / `<S-l>` | Previous / next buffer |
| `<leader>bd` | Delete buffer |
| `gd` / `gr` | Go to definition / references |
| `K` | Hover docs |
| `<leader>ca` | Code action |
| `<leader>cr` | Rename symbol |
| `<leader>gg` | Lazygit |
| `<leader>l` | Lazy plugin manager |
| `<C-/>` | Toggle terminal |

> **Key insight:** You do not memorize LazyVim. Press `Space` and wait: which-key groups keys by first letter (`f` find, `g` git, `c` code, `b` buffer). The menu is the manual.

### Try it

1. Press `Space`, wait, read the groups. Try `Space` `f` and read again.
2. `<leader><space>`, type part of a filename, `Enter`.
3. On a function call, `gd` to jump in, `<C-o>` to jump back.
4. `<leader>cr` to rename a variable across the project.
5. `<C-/>` to open a terminal, `<C-/>` again to hide it.

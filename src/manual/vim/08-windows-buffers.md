# Windows & buffers

**Why:** Buffers are open files, windows are views onto them. Juggle many files without leaving Vim.

| Key | Does |
| --- | --- |
| `:e file` | Edit (open) a file |
| `:ls` | List buffers |
| `:bn` / `:bp` | Next / previous buffer |
| `:bd` | Delete (close) buffer |
| `<C-^>` | Toggle last two buffers |
| `<C-w>s` / `<C-w>v` | Split horizontal / vertical |
| `<C-w>h/j/k/l` | Move to window left/down/up/right |
| `<C-w>q` | Close window |
| `<C-w>o` | Close all other windows |
| `<C-w>=` | Equalize window sizes |

> **Key insight:** Closing a window does not close the file. A buffer stays loaded until `:bd`. So split freely, close freely: your files stay put.

### Try it

1. `:e` another file, then `<C-^>` to flip back and forth.
2. `<C-w>v` to split, `<C-w>l` / `<C-w>h` to hop between halves.
3. `:ls` to see buffers, `:b2` to jump to buffer 2.
4. `<C-w>o` to go back to a single window.

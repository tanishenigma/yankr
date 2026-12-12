# Visual mode

**Why:** See exactly what you are about to change before the verb hits.

| Key | Does |
| --- | --- |
| `v` | Visual, by character |
| `V` | Visual, by line |
| `<C-v>` | Visual block (columns) |
| `o` | Jump to other end of selection |
| `gv` | Reselect last selection |
| `d` `c` `y` `>` `<` | Operators act on selection |
| `I` / `A` (block) | Insert / append on every line |
| `~` / `u` / `U` | Toggle / lower / upper case |

> **Key insight:** Visual mode flips the grammar to **noun then verb**: select first, then act. Prefer `diw` over `viwd` for repeatable edits (`.` works better), but use Visual when the shape is odd.

### Try it

1. `V` then `3j` then `>` to indent 4 lines.
2. `<C-v>`, `3j`, `I`, type `// `, `Esc`: comment 4 lines at once.
3. `vi(` to select inside parens, then `y`.
4. Make a selection, `Esc`, then `gv` to bring it back.

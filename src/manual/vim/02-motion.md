# Motion

**Why:** Moving by meaning (words, lines, paragraphs) beats holding an arrow key.

| Key | Does |
| --- | --- |
| `h` `j` `k` `l` | Left, down, up, right |
| `w` / `b` | Next word start / previous word start |
| `e` | End of word |
| `W` / `B` / `E` | Same, but WORDS (split on spaces only) |
| `0` / `^` / `$` | Line start / first non-blank / line end |
| `gg` / `G` | First line / last line |
| `{` / `}` | Previous / next paragraph |
| `f{c}` / `t{c}` | Jump to / just before char `c` on line |
| `;` / `,` | Repeat last `f`/`t` forward / backward |
| `%` | Jump to matching bracket |
| `<C-d>` / `<C-u>` | Half page down / up |

> **Key insight:** Motions take a count. `5j` moves 5 lines, `3w` moves 3 words. A count + motion is a precise jump, so you rarely need to press a key repeatedly.

### Try it

1. Jump to line end with `$`, back to the first character with `^`.
2. On a line with `(`, type `f(` then `%` to bounce between brackets.
3. Move 3 words with `3w`, then back with `3b`.
4. Go to the bottom with `G`, top with `gg`.

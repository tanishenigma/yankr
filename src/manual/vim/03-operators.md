# Operators

**Why:** Operators are verbs. Combine them with any motion and you get hundreds of commands from a dozen keys.

| Key | Does |
| --- | --- |
| `d` | Delete (cut) |
| `c` | Change (delete, then Insert) |
| `y` | Yank (copy) |
| `p` / `P` | Put after / before cursor |
| `>` / `<` | Indent / dedent |
| `dd` `cc` `yy` | Doubled = act on whole line |
| `D` / `C` | Delete / change to line end |
| `x` | Delete char under cursor |
| `r{c}` | Replace one char with `c` |
| `.` | Repeat last change |

> **Key insight:** Grammar is **verb + noun**. `d` + `w` = delete word. `c` + `$` = change to line end. `y` + `}` = yank paragraph. Add a count: `d3w`. Learn a new motion and every verb gains it for free.

### Try it

1. Delete a word with `dw`, then repeat on the next word with `.`.
2. Change to end of line: `c$` (or `C`), type new text, `Esc`.
3. Yank a line with `yy`, paste it below with `p`.
4. Delete up to the next comma: `dt,`.
5. Indent 3 lines: `>2j`.

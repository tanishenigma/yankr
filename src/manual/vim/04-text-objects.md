# Text objects

**Why:** Edit the thing the cursor is *in* (a word, quotes, brackets) without first moving to its edge.

| Key | Does |
| --- | --- |
| `iw` / `aw` | Inner word / a word (with space) |
| `i"` / `a"` | Inside quotes / including quotes |
| `i(` / `a(` | Inside parens / including parens (`ib` too) |
| `i{` / `a{` | Inside braces / including braces (`iB` too) |
| `i[` / `it` | Inside brackets / inside an HTML tag |
| `ip` / `ap` | Inner paragraph / a paragraph |

> **Key insight:** Text objects are nouns that only work after a verb (or in Visual mode). `i` = inner, `a` = around. So `ciw` = change inner word, `da"` = delete a quoted string, `yi(` = yank function args. The cursor can be anywhere inside.

### Try it

1. Cursor mid-word: `ciw`, type a replacement, `Esc`.
2. Inside `"hello"`: `ci"` to rewrite the string.
3. Inside `foo(a, b)`: `di(` to clear the arguments.
4. Select a paragraph with `vip`, then yank it with `y`.

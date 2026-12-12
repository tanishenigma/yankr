# Search

**Why:** Searching is the fastest motion to anything you can see or name.

| Key | Does |
| --- | --- |
| `/pattern` | Search forward |
| `?pattern` | Search backward |
| `n` / `N` | Next / previous match |
| `*` / `#` | Search word under cursor forward / backward |
| `:s/old/new/` | Replace first match on line |
| `:%s/old/new/g` | Replace all in file |
| `:%s/old/new/gc` | Replace all, confirm each |
| `:noh` | Clear search highlight |

> **Key insight:** Search is a motion, so it composes with operators. `d/foo` deletes up to `foo`. And `*` then `cgn` + `.` changes matches one by one, with you choosing each.

### Try it

1. Put the cursor on a variable name, press `*`, then `n` a few times.
2. Search `/TODO`, jump through hits with `n` / `N`.
3. Rename everywhere: `:%s/oldName/newName/g`.
4. `*` on a word, `cgn`, type new text, `Esc`, then `.` `.` to repeat.

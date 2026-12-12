# Undo & redo

**Why:** Fearless editing. Any mistake is one key away from gone.

| Key | Does |
| --- | --- |
| `u` | Undo |
| `<C-r>` | Redo |
| `U` | Undo all changes on the last changed line |
| `.` | Repeat last change |
| `:earlier 5m` | Go back 5 minutes in time |
| `:later 5m` | Go forward 5 minutes |

> **Key insight:** One undo step = one change. A whole Insert session (from `i` to `Esc`) is one change, so `u` removes all of it. Short, deliberate Insert visits make undo precise.

### Try it

1. Delete a line with `dd`, undo with `u`, redo with `<C-r>`.
2. Type a sentence in one Insert session, `Esc`, then `u`: the whole sentence vanishes.
3. Make three edits, then `3u` to undo all three.

# Sessions

tmux keeps your terminals running after you close the window or lose SSH. A **session** holds **windows** (tabs), and a window holds **panes** (splits).

Almost every tmux key starts with the **prefix**, `C-b`: hold Ctrl, press `b`, let go, then press the next key.

- `tmux new -s work` starts a session named work.
- `C-b d` detaches. Everything keeps running.
- `tmux ls` lists sessions, and `tmux attach -t work` returns to one.
- `C-b s` switches between sessions from inside tmux.

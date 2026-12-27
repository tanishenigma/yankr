# Scrolling and config

The mouse wheel does not scroll tmux history by default. Press `C-b [` to enter **copy mode**, move with the arrows or PageUp, and press `q` to leave.

To scroll with the mouse, add `set -g mouse on` to `~/.tmux.conf`, then run `tmux source-file ~/.tmux.conf`.

`C-b ?` lists every binding.

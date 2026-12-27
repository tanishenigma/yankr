# Fixing mistakes

- `git restore --staged <file>` unstages a file and keeps your edits.
- `git restore <file>` throws away uncommitted edits. **This cannot be undone.**
- `git commit --amend` fixes the last commit.
- `git reset --soft HEAD~1` removes the last commit and keeps its changes staged.
- `git revert <commit>` undoes a commit that is already pushed, by adding a new one.
- `git stash` sets work aside, and `git stash pop` brings it back.
- `git reflog` finds commits you think you lost.

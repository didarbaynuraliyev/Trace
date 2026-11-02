## How it works

1. Keep a window `[left, right]` with no repeats, and a set that holds exactly its characters.
2. For each `right`, while `s[right]` is already in the set, remove `s[left]` and move `left` one step.
3. Add `s[right]` to the set and update `best` with `right - left + 1`.

## Complexity

- **Time:** O(n). Each index enters the window once, when `right` reaches it, and leaves at most once, when `left` passes it. That's at most 2n steps, each with O(1) set work.
- **Space:** O(min(n, m)) for the set, where `m` is the number of distinct characters.

## Compared with the best approach

It's accepted and has the same O(n) bound. The difference is the left edge. A set only knows *whether* a character is in the window, not *where*, so `left` has to crawl past every character before the old copy. In `"cadbzabcde"`, the second `b` removes `d` and then `b`, one at a time. The best approach remembers each character's last index, so `left` jumps there in one assignment and each character costs a single map lookup. This version is still a good answer, and it avoids the stale-index check (`previous >= left`) that the jump needs.

## How it works

1. `search(remaining, path)` may pick **any** candidate at every step: the loop always starts at the first one, and candidates bigger than `remaining` are skipped with `continue`, since the array isn't sorted.
2. When `remaining == 0`, the path is one ordered sequence that hits the target. Copy it, sort the copy into `combination`, and try to add it to the set `seen`.
3. `seen.add` returns `true` only the first time a combination appears, and only then does it go into `result`. Every other ordering of the same numbers was built for nothing and is thrown away.

## Complexity

- **Time:** O(n^(t/m)), where `t` is the target and `m` the smallest candidate: up to `n` branches on each of up to `t/m` levels. This is the same loose bound as the best approach, but here it counts every **ordering**: a combination of `L` numbers is reached once per distinct order, up to `L!` times. With candidates 2…31 and target 20 it makes 10,946 calls and finds 4,181 sequences for just 137 combinations.
- **Space:** O(t/m + k) for the recursion and the path, plus the set of the `k` distinct combinations.

## Compared with the best approach

The best approach makes each call start at the index it picked last, so every combination comes out in one canonical order and nothing needs deduplicating: 627 calls on the same input instead of 10,946, with no sorting or hashing of the answers. Here 4,044 of the 4,181 sequences are repeats that are built, sorted, hashed and dropped. It is still the most direct translation of "pick numbers until the sum is right", and with targets of at most 40 it passes, so it's a fair first draft before you notice that the order of picks doesn't matter.

## How it works

1. `set(key, value, timestamp)` appends `(timestamp, value)` to `key`'s `ArrayList` in O(1) amortized time.
2. `get(key, timestamp)` walks `key`'s list backwards from the newest version (`entries.size() - 1`) down to `0` and returns the first entry with `timestamp <= t`, or `""` if none qualifies.

## Complexity

- **Time:** O(1) amortized per `set`, **O(n) per `get`**. With `10⁵` versions on one key and `10⁵` queries near the middle of its history, `get` performs about `5·10⁹` checks and times out.
- **Space:** O(N) across all `N` stored versions.

## Compared with the best approach

Walking from the back is fast when callers almost always read the latest state, but any query into older history degrades to a linear scan even though the list is already sorted by timestamp. Replacing the backward loop with binary search keeps the exact same `ArrayList` storage and O(1) `set` while cutting every `get` from O(n) to O(log n) (`≤ 17` probes at `10⁵` versions).

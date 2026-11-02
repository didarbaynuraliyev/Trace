## How it works

1. Map each `key` to a `TreeMap<Integer, String>` keyed by `timestamp`.
2. `set(key, value, timestamp)` inserts `(timestamp, value)` into `key`'s `TreeMap`.
3. `get(key, timestamp)` looks up `versions.floorEntry(timestamp)`, which returns the greatest timestamp key `<= timestamp` in O(log n) time (or `null` if none exists).

## Complexity

- **Time:** **O(log n) per `set`** and **O(log n) per `get`**, where `n` is the number of versions stored for `key`.
- **Space:** O(N) across all `N` versions, with higher constant overhead per version for red-black tree nodes and boxed `Integer` keys.

## Compared with the best approach

`TreeMap.floorEntry` makes the code tiny and handles **arbitrary out-of-order writes** effortlessly—so it is the right data structure whenever a follow-up drops the monotonic-timestamp guarantee. Under this problem's constraint that timestamps per key arrive in strictly increasing order, `ArrayList` append is O(1) amortized with contiguous memory instead of O(log n) tree rebalancing and pointer chasing on every `set`.

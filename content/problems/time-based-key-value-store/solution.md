## Intuition

Each key needs its full history, not just its latest value. Since timestamps for a key only grow, appending every new version to the end of a list keeps that list **sorted by time for free**. A query "value at time `t`" then asks for the last entry whose timestamp is at most `t`, which is a binary search for a boundary: entries look like `≤ t, ≤ t, …, ≤ t, > t, …, > t`, and we want the last `≤ t`.

## Brute force: O(n) per get

Keep the same per-key lists and, for `get`, walk the list and remember the last entry with timestamp `≤ t`. With 10⁵ versions of one key and 10⁵ reads of times in the middle of its history, that is about 5·10⁹ steps.

## Hash map of sorted lists + binary search

- `set(key, value, timestamp)`: append `(timestamp, value)` to `key`'s list. O(1) amortized.
- `get(key, t)`: binary search that list, starting with `answer = ""`:
  1. `mid = lo + (hi - lo) / 2`.
  2. If `entries[mid].timestamp ≤ t`, it is a valid version. Save its value in `answer` and look for a later one: `lo = mid + 1`.
  3. Otherwise it is too new: `hi = mid - 1`.
  4. When the range is empty, `answer` holds the latest valid version, or `""` if none qualified.

For timestamps `[1, 4, 7, 10, 13, 16]` and `t = 11`: 7 qualifies (save it, go right), 13 is too new (go left), 10 qualifies (save it, go right). The range is empty, and the answer is the version from time 10.

A `TreeMap<Integer, String>` per key with `floorEntry(t)` is an equally fast alternative; the explicit binary search shows what that call does.

## Complexity

- **Time:** O(1) amortized for `set`, O(log n) for `get`, where `n` is the number of versions of that key.
- **Space:** O(N) for all `N` versions ever set.

## Pitfalls

- **"At most `t`" includes `t` itself.** Use `≤`, so a version set at exactly time 8 is visible to `get(key, 8)`.
- **Missing keys.** `history.get(key)` returns `null` for a key that was never set; use `getOrDefault` with an empty list or check first.
- **Queries before the first version** must return `""`. Starting with `answer = ""` handles it: no entry ever qualifies, so it is never overwritten.

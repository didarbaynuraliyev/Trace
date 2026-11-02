## How it works

1. Car `i` leads a fleet if and only if **no** car ahead of it (`position[j] > position[i]`) would take at least as long on an empty road (`aheadArrival >= myArrival`).
2. Why does that hold even when cars ahead slow each other down? Any fleet ahead arrives at the empty-road time of its **slowest** member, which is just one of those `position[j] > position[i]` cars. So if `myArrival` is strictly greater than every individual `aheadArrival`, it is also strictly greater than every fleet ahead.
3. Loop over every car `i`, scan all `j = 0 … n - 1` for a blocking car ahead (`caught = true`), and increment `fleets` whenever `!caught`.

## Complexity

- **Time:** O(n²). Every car scans up to `n` other cars—up to `n² = 9·10¹⁰` checks at `n = 3·10⁵` when no car catches another.
- **Space:** O(1) auxiliary memory.

## Compared with the best approach

Without sorting, every car repeatedly checks cars behind it (`position[j] <= position[i]`) and re-computes empty-road arrival times for cars ahead. Sorting once in O(n log n) orders the road from front to back so a single pass with one `slowest` variable settles all merges in O(n) steps. Brute force only wins when `n` is tiny and you cannot allocate O(n) space to sort indices or pairs.

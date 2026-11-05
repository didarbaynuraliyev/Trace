## Intuition

Put a wall balloon worth `1` at each end: `vals = [1, ...nums, 1]`. The walls never burst, and they make the "use 1 if there is no neighbour" rule automatic.

Now look at a range `[left..right]` and ask which balloon in it bursts **last**. Call it `k`. When `k` bursts, every other balloon in the range is already gone, so its neighbours are exactly the two balloons just outside the range, `vals[left-1]` and `vals[right+1]`. It pays `vals[left-1] · vals[k] · vals[right+1]`.

Before that, `k` stood in the middle the whole time, so it separated the range into two independent parts. Bursts in `[left..k-1]` always see `k` as their right boundary, and bursts in `[k+1..right]` always see `k` as their left boundary. Each part is the same problem on a smaller range, with known walls on both sides.

### Why "last" and not "first"?

If you split at the balloon that bursts **first**, its two neighbours become adjacent right after. A later burst on the left side may then pay with a balloon from the right side. The two halves are no longer independent, and the subproblem would have to remember which balloons are still alive, which means exponentially many states. Choosing the last balloon keeps both walls of every subrange fixed, so a range is fully described by `(left, right)`.

## Bottom-up interval table

Let `best[left][right]` be the most coins from bursting exactly `left..right` while the outside neighbours are still standing:

```
best[left][right] = max over last in [left, right] of
    vals[left-1]·vals[last]·vals[right+1] + best[left][last-1] + best[last+1][right]
```

An empty range is worth 0. There are O(n²) ranges and each tries O(n) last balloons, so solving each range once gives O(n³). A range only needs strictly shorter ranges, so fill the table by increasing length:

1. For `len = 1..n`, for every `left` with `right = left + len - 1 ≤ n`:
2. For every `last` in `[left, right]`, compute `vals[left-1]·vals[last]·vals[right+1] + best[left][last-1] + best[last+1][right]` and keep the maximum.
3. Return `best[1][n]`.

The table is `(n + 2) × (n + 2)`, so the empty ranges `best[left][left-1]` and `best[right+1][right]` exist and stay 0.

For `nums = [2, 4, 3]`: `best[1][2] = 30`, since the 2 bursts last there (`1·2·3 = 6` plus `best[2][2] = 2·4·3 = 24`). For the full range, bursting the 3 last pays `1·3·1 = 3 + best[1][2] = 30`, so the answer is 33.

There is no meaningful space optimization. The recurrence reads arbitrary shorter ranges, not just the previous row, so the whole triangle has to stay.

## Complexity

- **Time:** O(n³). There are about n²/2 ranges, and each tries up to n last balloons. For `n = 300` that is about 4.5·10⁶ steps.
- **Space:** O(n²) for the table.

## Pitfalls

- **Neighbours of the last balloon are outside the range:** `vals[left-1]` and `vals[right+1]`, not `vals[last-1]` and `vals[last+1]`.
- **Fill order.** Iterating `left` and `right` naively can read a range before it is computed. Loop over the length, or loop `left` downward and `right` upward.
- **Pad with 1, not 0.** A missing neighbour counts as 1. A 0 wall would make every edge burst worthless.
- **Zero balloons are useful.** They pay nothing, but bursting them early can make two big balloons neighbours (see `[4, 0, 4]`).

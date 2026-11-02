## How it works

Sort `nums` so duplicate `nums[i]` values can be skipped and `nums[i] > 0` stops early. Then for each `i`, create a `HashSet<Integer>` `seen` and scan `j` from `i + 1` to the end:

1. Compute `need = -nums[i] - nums[j]`.
2. If `seen` contains `need`, record `[nums[i], need, nums[j]]` and advance `j` past equal neighbours so the same triplet isn't emitted twice.
3. Add `nums[j]` to `seen`.

## Complexity

- **Time:** O(n²). Sorting is O(n log n), and for each of up to `n` starting positions the inner scan does O(n) hash lookups and insertions.
- **Space:** O(n) extra for `seen` on each outer iteration, plus boxing every visited `int` into an `Integer`.

## Compared with the best approach

Once you have already paid O(n log n) to sort `nums`, using a `HashSet` for the inner Two Sum search throws away the sorted order you just created: it allocates up to `n` sets, boxes up to `n²/2` integers (`~4.5·10⁶` at `n = 3000`), and runs noticeably slower due to hash overhead. Converging two pointers solve the same sorted pair search in place with O(1) extra memory. A hash-set approach only makes sense when modifying or copying the input to sort is forbidden.

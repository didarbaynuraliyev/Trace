## Intuition

Every increasing subsequence ends at some element. Let `len[i]` be the length of the longest one ending exactly at `nums[i]`. It is `nums[i]` alone, or `nums[i]` appended to the best subsequence ending at some earlier `j` with `nums[j] < nums[i]`. That recurrence gives an O(n²) DP: for `[3, 8, 4, 9, 2, 5, 6]` it produces `len = [1, 2, 2, 3, 1, 3, 4]`, but at `n = 10⁵` it makes about 5·10⁹ comparisons.

To go faster, flip the question. Instead of "for each element, which length?", ask "for each length, what is the **smallest possible last element**?" A subsequence that ends lower is always at least as easy to extend, so for every length only the smallest tail matters. Those smallest tails turn out to be sorted, so the right length for a new element is found by binary search.

## Patience sorting: smallest tails + binary search

Keep `tails`, where `tails[k]` is the smallest value that ends any increasing subsequence of length `k + 1` among the elements seen so far.

- `tails` is strictly increasing. A subsequence of length `k + 2` contains one of length `k + 1` that ends at a smaller value, so `tails[k] < tails[k + 1]`.
- For a new value `x`, find the first slot `lo` with `tails[lo] ≥ x` (binary search). Every slot before it has a tail `< x`, so `x` extends a subsequence of length `lo` into one of length `lo + 1`, and `x` is now the smallest known tail for that length: set `tails[lo] = x`.
- If `lo` equals the current size, `x` is larger than every tail and the longest subsequence grows by one.

For `[3, 8, 4, 9, 2, 5, 6]`, `tails` evolves as `[3]`, `[3, 8]`, `[3, 4]`, `[3, 4, 9]`, `[2, 4, 9]`, `[2, 4, 5]`, `[2, 4, 5, 6]`. The final size is 4.

Two things worth noticing:

- The slot `lo` where `x` lands equals `len[i] - 1` from the O(n²) DP, so this method computes the same table, just faster.
- `tails` is **not** necessarily a real subsequence: `[2, 4, 9]` takes the 2 from after the 9. Only its length is meaningful. To recover an actual subsequence, record `len[i]` (or a parent pointer) for each element.

The DP has no O(1)-space version: any earlier `len[j]` might be needed.

## Complexity

- **Time:** O(n log n). One binary search per element.
- **Space:** O(n) for `tails`.

## Pitfalls

- **Strictly increasing means `≥`, not `>`, in the search.** Search for the first tail `≥ x`, so an equal value replaces instead of extending. With `> x`, `[5, 5]` would wrongly give 2.
- **Don't read `tails` as the answer subsequence.** Its values can come from different subsequences.
- **Avoid `(lo + hi) / 2` overflow habits.** Here `hi ≤ n`, so it can't overflow, but `>>> 1` is a good reflex.
- **The answer is at least 1** because `nums` is non-empty.

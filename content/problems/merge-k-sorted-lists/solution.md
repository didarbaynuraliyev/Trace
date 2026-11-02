## Intuition

You already know how to merge **two** sorted linked lists in linear time and O(1) extra space. If you fold all `k` lists into a single accumulator one at a time (`(((L₀ + L₁) + L₂) + …)`), the accumulator grows every round and early nodes get walked `k − 1` times.

Instead, arrange the merges like a tournament bracket: merge `(L₀, L₁)`, `(L₂, L₃)`, `(L₄, L₅)`, … in parallel rounds. Every round touches each of the `N` nodes at most once and cuts the number of remaining lists in half, so after `⌈log₂ k⌉` rounds only one sorted list remains—and you never allocate a heap or recursion stack.

## Bottom-up pairwise divide and conquer

Reuse the `lists` array itself to hold the survivors of each round, indexed by stride `step = 1, 2, 4, …`:

1. If `lists.length == 0`, return `null`.
2. Outer loop: `for (int step = 1; step < lists.length; step *= 2)`.
3. Inner loop: `for (int i = 0; i + step < lists.length; i += step * 2)`, merge `lists[i]` with `lists[i + step]` using the dummy-head two-list merge and store the result back in `lists[i]`. Any odd list left without a partner simply waits in place for a later round.
4. Once `step >= lists.length`, every list has been folded into `lists[0]`; return `lists[0]`.

For `[[2, 5, 9], [1, 6], [3, 4, 8]]`:
- `step = 1`: `lists[0]` merges `[2, 5, 9]` and `[1, 6]` into `1 → 2 → 5 → 6 → 9`; `lists[2]` (`3 → 4 → 8`) waits.
- `step = 2`: `lists[0]` merges `1 → 2 → 5 → 6 → 9` and `3 → 4 → 8` into `1 → 2 → 3 → 4 → 5 → 6 → 8 → 9`.

## Complexity

- **Time:** O(N log k). There are `⌈log₂ k⌉` rounds (`≤ 15` at `k = 2·10⁴`), and each round visits the `N` nodes at most once.
- **Space:** O(1) extra. Each `mergeTwo` uses one temporary dummy node and two pointers, reusing the input nodes in place.

## Pitfalls

- **Loop condition `i + step < lists.length`.** Checking `i < lists.length` reads `lists[i + step]` out of bounds when the number of active lists in a round is odd.
- **Increment `i` by `step * 2`, not `step`.** Advancing by `step` would merge a list twice in the same round.
- **Guard `lists.length == 0`.** When `k == 0`, `lists[0]` does not exist; when `k > 0` and all lists are empty, `lists[0]` safely holds `null`.

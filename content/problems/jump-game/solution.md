## Intuition

From index `i` you may jump *any* distance up to `nums[i]`, not only the maximum. So if you can reach index `j`, you can reach every index between `i` and `j` on the way there. The reachable indices therefore always form one unbroken block `0..reach`, with no holes.

That makes the question easy: walk forward, and as long as the index you are on lies inside the block, it can extend the block to `i + nums[i]`. If you ever step onto an index outside the block, there is a gap that nothing can cross.

## Brute force

Keep a boolean `reachable[]`. For every reachable `i`, mark `i + 1 … i + nums[i]` as reachable, and at the end check the last index. With long jumps that marks up to `nums[i]` cells per index, around 2·10¹⁰ steps for the largest inputs. **O(n · max jump)**, which is O(n²) in the worst case, and O(n) space.

## Greedy: farthest reach

Keep a single integer `reach`, the right edge of the reachable block.

1. Start with `reach = 0`.
2. For each `i` from left to right: if `i > reach`, return `false`. Otherwise set `reach = max(reach, i + nums[i])`.
3. If the loop finishes, return `true`.

**Why the maximum is all you need.** Two facts make the single number enough. First, the block has no holes, as argued above, so `reach` fully describes it. Second, a reachable index can only make the block bigger, never smaller, so taking the maximum never throws away a possibility. The scan visits indices in order, and the block only grows to the right, so by the time the scan arrives at `i` every index that could extend the block past `i` has already been processed. If `i` is still outside, it stays outside forever.

For `[1, 2, 0, 1, 0, 3]`, `reach` grows 1, 3, 3, 4, 4. Index 4 has jump 0 and nothing before it gets past 4, so at `i = 5` the scan finds `5 > 4` and returns `false`.

## Complexity

- **Time:** O(n), each index is visited once.
- **Space:** O(1).

## Pitfalls

- **A zero is only a problem when it ends the block.** In `[2, 0, 3, 0, 0, 1]` the 0 at index 1 is jumped over. Don't return `false` just because you see a 0.
- **Check `i > reach` before using `nums[i]`.** Updating `reach` from an unreachable index would invent jumps that can't happen.
- **A single element is already at the end.** `[0]` returns `true`: you start on the last index.
- **Don't commit to a single route.** "Always jump as far as possible" fails on `[2, 3, 0, 0, 1]`: the longest first jump lands on the 0 at index 2, while the short jump to index 1 leads to the end. `reach` avoids choosing at all, because it covers every route at once.

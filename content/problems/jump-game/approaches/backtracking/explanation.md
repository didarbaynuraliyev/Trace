## How it works

1. `canReach(nums, i)` returns true as soon as `i` is at or past the last index.
2. Otherwise it tries every jump from `i`, longest first: `step = nums[i]` down to 1. It returns true as soon as one `canReach(nums, i + step)` succeeds.
3. If no jump works, it returns false. The answer is `canReach(nums, 0)`.

## Complexity

- **Time:** O(2ⁿ). Nothing remembers that an index is a dead end, so it is explored again from every route that reaches it. On the stress test every index can jump to the 0 just before the end, and there are more than 2¹⁰⁰⁰⁰⁰ routes into it.
- **Space:** O(n) for the recursion, one call per jump on the current route.

## Compared with the best approach

Trying the longest jump first finds a route quickly when one exists, so both examples finish in a few calls. The cost shows up when the answer is false: every route has to fail before the search gives up. The greedy scan never picks a route. It uses the fact that the reachable indices form one block from 0 to `reach`, so one number replaces the whole search. A memo of dead ends would also stop the blow-up, but each index would still try up to `nums[i]` jumps.

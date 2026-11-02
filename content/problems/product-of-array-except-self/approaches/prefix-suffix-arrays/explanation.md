## How it works

1. **Prefix array.** `prefix[0] = 1`. For `i = 1 … n−1`: `prefix[i] = prefix[i−1] · nums[i−1]`. Now `prefix[i]` is the product of everything left of `i`.
2. **Suffix array.** `suffix[n−1] = 1`. For `i = n−2 … 0`: `suffix[i] = suffix[i+1] · nums[i+1]`. Now `suffix[i]` is the product of everything right of `i`.
3. **Combine.** `answer[i] = prefix[i] · suffix[i]`. `nums[i]` is in neither half, so it never joins its own product.

For `[2, 3, 4, 5]`: `prefix = [1, 2, 6, 24]`, `suffix = [60, 20, 5, 1]`, so `answer = [60, 40, 30, 24]`.

## Complexity

- **Time:** O(n), three linear passes.
- **Space:** O(n) extra for the `prefix` and `suffix` arrays.

## Compared with the best approach

It's just as fast and it's accepted. But it holds two extra arrays of `n` ints, 4·10⁵ ints at `n = 2·10⁵`, which the follow-up asks you to avoid. The best approach writes the prefixes straight into `answer` and replaces the suffix array with one running variable, so it needs O(1) extra space. Building the two arrays is still the clearest way to discover the idea, and a good first step before squeezing out the memory.

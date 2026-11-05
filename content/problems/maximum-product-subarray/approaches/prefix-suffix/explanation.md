## How it works

Cut the array at its zeros. Inside a zero-free stretch every `|x| ≥ 1`, so making a block longer never shrinks the size of its product; only the sign can flip. With an even number of negatives the whole stretch wins. With an odd number, the best block stops just before the last negative or starts just after the first one. Either way it's a prefix or a suffix of the stretch.

1. `prefix` multiplies `nums[i]` from the left and `suffix` multiplies `nums[n − 1 − i]` from the right, in the same loop.
2. After each step, `best = max(best, prefix, suffix)`.
3. When `prefix` or `suffix` becomes 0, a zero was just passed: reset it to 1 so the next stretch starts fresh. The 0 itself was already offered to `best`.

## Complexity

- **Time:** O(n). One loop, two multiplications per index.
- **Space:** O(1). Three integers.

## Compared with the best approach

It ties the best approach: the same O(n) time and O(1) space, and it's short. It loses on reach. The argument only works because every nonzero integer has `|x| ≥ 1`: with fractions, `[0.5, 4, 0.5]` has its best block, `4`, strictly in the middle, and no prefix or suffix finds it. It also reads the array from the right end, so it can't run on a stream. Tracking the largest and the smallest product ending at each index reads left to right only and handles both cases.

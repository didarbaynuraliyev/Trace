## How it works

1. A subset of `n` distinct numbers is `n` yes/no answers, and so is an `n`-bit number. Count `mask` from `0` to `2ⁿ − 1`.
2. For every `mask`, start an empty `subset` and test each bit `i` with `mask & (1 << i)`. If the bit is set, add `nums[i]`.
3. Store `subset`. Different masks give different subsets, so nothing repeats.

## Complexity

- **Time:** O(n · 2ⁿ). Every one of the `2ⁿ` masks tests all `n` bits: 10,240 tests at `n = 10`, and 5,120 of them find a 0 and add nothing.
- **Space:** O(1) extra besides the output, just `mask` and `i`.

## Compared with the best approach

It's a tie in complexity, and nothing can be faster, because the answer itself holds n · 2ⁿ⁻¹ numbers. It's the shortest code and needs no recursion. But every mask is rebuilt from scratch with `n` tests, while take-or-skip shares the calls of a common prefix and makes 2,047 calls at `n = 10`. A mask also can't stop halfway, so the idea doesn't carry over to searches that drop dead branches, like Combination Sum or N-Queens, and an `int` mask caps `n` at 31. It's a fine choice when a small set's subsets are a building block, as in bitmask DP.

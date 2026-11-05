## How it works

1. Fill an array `picks` of length `n` position by position, letting every position pick any index `0 … n − 1`. Nothing is checked while building.
2. When every position is filled, `allDifferent` walks `picks` with a `boolean[] seen` and returns `false` at the first index that appears twice.
3. If every index appears once, turn the picks into the values `nums[i]` and store the ordering.

## Complexity

- **Time:** O(n · nⁿ). It builds all `nⁿ` sequences and checks each in O(n): 46,656 sequences and 55,987 calls at `n = 6`.
- **Space:** O(n) for `picks`, `seen` and the recursion, besides the output.

## Compared with the best approach

It never prunes. A sequence that repeats a number at its second position is still completed in every possible way, and only then rejected. At `n = 6` it throws away 45,936 of 46,656 sequences (98.5%) to keep 720, while the used[] search checks each number as it is placed, so all of its 1,957 calls lead to an answer. It's accepted only because `n ≤ 6`. The best approach uses the same boolean-array check, but at every step instead of once at the end.

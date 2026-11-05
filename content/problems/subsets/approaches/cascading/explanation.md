## How it works

1. Start `result` with the empty subset.
2. For each `num`, fix `size = result.size()`. For each of the first `size` subsets, copy it, add `num` and append the copy to `result`.
3. After the round for `num`, `result` holds every subset of the numbers seen so far: the old ones without `num` and their copies with it. Fixing `size` first keeps the new copies from being copied again in the same round.

## Complexity

- **Time:** O(n · 2ⁿ). It makes `2ⁿ − 1` copies, which together write exactly the n · 2ⁿ⁻¹ numbers of the answer: 1,023 copies and 5,120 numbers at `n = 10`.
- **Space:** O(1) extra besides the output, because every copy is part of the answer.

## Compared with the best approach

It's a tie on time, and it does the least work of the three: no recursion, no undo and no test that adds nothing, since every copy is an answer. It even needs O(1) extra space where the best approach keeps an O(n) path and call stack. It isn't marked best only because it is breadth first and keeps every partial result. That's free here, where every partial result is an answer, but in Combination Sum or N-Queens most partial paths are dead ends, and backtracking holds just one of them at a time. It's a great choice whenever every prefix is itself an answer, and after sorting, with one tweak (when a value repeats, extend only the copies made in the previous round), it also solves Subsets II.

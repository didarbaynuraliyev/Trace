## How it works

1. Recursively fill a `char[] current` of length `2 * n` by trying both `'('` and `')'` at every index `pos`, with no pruning along the way.
2. Whenever `pos == current.length`, pass `current` to `isBalanced`.
3. `isBalanced` scans left to right with a `balance` counter (`+1` for `'('`, `-1` for `')'`), returning `false` as soon as `balance < 0` and checking `balance == 0` at the end. Balanced strings are added to `result`.

## Complexity

- **Time:** O(2²ⁿ · n). There are `2²ⁿ` full candidates (`65,536` at `n = 8`), and `isBalanced` inspects up to `2n` characters per candidate.
- **Space:** O(n) besides the output, for the `2n`-character buffer `current` and recursion depth `2n`.

## Compared with the best approach

Generating first and filtering second builds huge subtrees that were already invalid near the root—for example, all `2²ⁿ⁻¹` strings starting with `')'` fail on their very first character, yet every suffix is still enumerated. At `n = 8`, `64,106` of the `65,536` strings (`97.8%`) are discarded. Tracking `open` and `close` counts during recursion prunes unfixable prefixes immediately so every branch leads to one of the `Cₙ` valid answers, though generate-and-check is a handy sanity oracle in unit tests for small `n`.

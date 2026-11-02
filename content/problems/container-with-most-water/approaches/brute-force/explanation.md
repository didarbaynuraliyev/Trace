## How it works

Fix the left wall at index `i` and try every right wall `j > i`. For each pair, compute `area = Math.min(height[i], height[j]) * (j - i)` and update `best` whenever `area` beats it.

## Complexity

- **Time:** O(n²). Every pair `i < j` is measured, so at `n = 2·10⁵` that is `n·(n − 1)/2 ≈ 2·10¹⁰` pairs.
- **Space:** O(1). Only `best`, `area` and the two loop indices.

## Compared with the best approach

Brute force keeps testing narrower containers with the same short wall even after its widest possible container has already been measured. Starting at the two outer ends and always dropping the shorter wall rules out `n − 2` pairs in a single step, cutting O(n²) down to `n − 1` checks. Brute force is still useful as a quick sanity oracle on tiny test inputs.

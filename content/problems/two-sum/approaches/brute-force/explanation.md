## How it works

Fix the first index `i`, then try every later index `j` as its partner. Return the first pair whose values add up to `target`. The inner loop starts at `i + 1`, so no element pairs with itself and no pair is checked twice.

## Complexity

- **Time:** O(n²). There are n·(n − 1)/2 pairs, so at `n = 3·10⁵` that's about 4.5·10¹⁰ checks.
- **Space:** O(1). Only the two indices.

## Compared with the best approach

It's the right first idea to say out loud in an interview, because it's obviously correct. But each number re-scans everything after it. The hash map answers "is my partner here?" with one lookup instead of a whole scan.

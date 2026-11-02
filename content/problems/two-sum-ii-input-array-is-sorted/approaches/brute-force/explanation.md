## How it works

Fix the first position `i` and scan every later position `j > i`. As soon as `numbers[i] + numbers[j] == target`, return the 1-based pair `[i + 1, j + 1]`.

## Complexity

- **Time:** O(n²). Up to `n·(n − 1)/2` pairs are tested, which reaches `4.5·10¹⁰` checks at `n = 3·10⁵`.
- **Space:** O(1). Only the loop indices `i` and `j`.

## Compared with the best approach

Brute force respects the O(1) memory rule, but ignores that `numbers` is already sorted: even after `numbers[i] + numbers[j]` shoots past `target`, it keeps testing larger partners, and every new `i` starts over from scratch. Converging two pointers use the sorted order to rule out a whole row or column of pairs on every comparison in O(n) time.

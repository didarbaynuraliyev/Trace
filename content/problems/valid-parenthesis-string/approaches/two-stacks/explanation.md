## How it works

1. Scan from left to right. Push the index of every `'('` onto `opens` and of every `'*'` onto `stars`.
2. A `')'` closes the most recent `'('` if there is one. Otherwise it uses the most recent star as `'('`. If both stacks are empty, nothing can close it: return false.
3. After the scan, every `'('` still in `opens` needs a star after it, read as `')'`. Pop both stacks together, latest with latest: if the `'('` comes after the star, return false.
4. Return true if no `'('` is left. The stars that remain are read as nothing.

## Complexity

- **Time:** O(n). Every index is pushed and popped at most once.
- **Space:** O(n) for the two stacks, up to 100 indices at `n = 100`.

## Compared with the best approach

It ties on time, and it is easy to argue about because it works with concrete positions, so it is a fine interview answer. But it stores up to n positions only to compare them later, and it needs a second phase for the brackets left open. The best approach handles both phases in one pass with two integers: `hi < 0` is the moment a `')'` has nothing left to close, and `lo` ending above 0 means some `'('` has nothing after it that can close it.

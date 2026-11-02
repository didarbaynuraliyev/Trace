## How it works

1. Start with `speed = 1`.
2. Count the hours at that speed: each pile takes `⌈pile / speed⌉`, computed as `(pile + speed - 1) / speed`.
3. If the total is more than `h`, the speed is too slow: add one and count again.
4. The first speed whose total fits in `h` is the answer, because every slower speed has already failed.

## Complexity

- **Time:** O(n · m), where `m = max(piles)`. The answer can be as large as `m`, and each speed costs a full pass over the `n` piles: up to 10⁹ passes over 10⁴ piles.
- **Space:** O(1).

## Compared with the best approach

It's obviously correct and a good way to check your hour formula, but it tests the speeds one by one and forgets everything it learned. The best approach uses the fact that speeds only get better as they grow: one test rules out a whole half of the range, so about 30 tests cover 10⁹ speeds. Starting the scan at `⌈sum / h⌉` instead of 1 skips some hopeless speeds, but when one huge pile dominates the answer is still far above that bound, so it doesn't fix the problem.

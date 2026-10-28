## Intuition

We are not searching inside an array here. We are searching for a number, the speed, and we can test any candidate in O(n): add up `⌈pile / k⌉` over all piles and compare with `h`.

The key property is that the test is **monotonic**. If speed `k` finishes in time, every faster speed does too; if `k` is too slow, every slower speed is too slow as well. Lined up from 1 to `max(piles)`, the speeds look like `too slow, too slow, …, too slow, ok, ok, …, ok`, and we want the first `ok`. Finding that boundary is a binary search.

The search can stop at `max(piles)`: at that speed every pile takes exactly one hour, and `h ≥ piles.length` guarantees that is enough.

## Brute force: O(n · max)

Try `k = 1, 2, 3, …` and return the first speed that fits in `h` hours. Each test costs O(n), and the answer can be as large as 10⁹, so with 10⁴ piles this is up to 10¹³ steps. Starting from the lower bound `⌈sum / h⌉` helps in some cases but not when one big pile dominates.

## Binary search on the speed

Keep `[lo, hi]` = `[1, max(piles)]`, a range that always contains the answer:

1. `speed = lo + (hi - lo) / 2`.
2. If the piles fit in `h` hours at `speed`, the answer is `speed` or slower: `hi = speed`. Keep `speed` itself in range, since it may be the answer.
3. Otherwise the answer is faster: `lo = speed + 1`.
4. When `lo == hi`, return it.

For `piles = [4, 9, 6, 13]` and `h = 7`: speed 7 takes 6 hours (fits, `hi = 7`), speed 4 takes 10 (too slow, `lo = 5`), speed 6 takes 7 (fits, `hi = 6`), speed 5 takes 8 (too slow, `lo = 6`). The answer is 6.

## Complexity

- **Time:** O(n · log m), where `m = max(piles)`. About 30 tests of O(n) each for `m = 10⁹`.
- **Space:** O(1).

## Pitfalls

- **Round up.** A pile of 9 at speed 4 takes 3 hours, not 2. Use `(pile + speed - 1) / speed` rather than floating-point `Math.ceil`.
- **Prefer a `long` for the hour count.** The binary search never probes a speed below half the answer, so with `h ≤ 10⁹` the total stays under about 2·10⁹ and an `int` survives, but only barely. A linear scan that starts at speed 1 would overflow badly (10⁴ piles of 10⁹ take 10¹³ hours), and the `long` costs nothing.
- **`hi = speed`, not `speed - 1`.** A speed that works may be the answer; dropping it can skip the minimum. With `lo < hi` and `hi = speed`, the loop still always shrinks.

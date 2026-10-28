## Intuition

The rules are a direct simulation: take the two largest values, maybe put their difference back, repeat. The only question is how to find the two largest values fast while new values keep arriving. A **max-heap** does exactly that: the largest value is always at the root, and both removing it and inserting a new value cost O(log n).

## Brute force: O(n² log n)

Sort the stones, smash the last two, insert the leftover, and sort again. Every round removes at least one stone, so there are up to `n - 1` rounds of O(n log n) each. With `n ≤ 30` this is fast enough in practice, but it does a lot of repeated work.

## Max-heap simulation

1. Push every stone into a max-heap.
2. While at least two stones remain, pop `heaviest` and then `second`.
3. If they differ, push `heaviest - second` back. If they are equal, both are gone.
4. Return the root if a stone remains, otherwise `0`.

For `[6, 3, 9, 2, 5]`: 9 and 6 leave 3, giving `{5, 3, 3, 2}`. Then 5 and 3 leave 2, giving `{3, 2, 2}`. Then 3 and 2 leave 1, giving `{2, 1}`. Finally 2 and 1 leave `1`.

## Complexity

- **Time:** O(n log n). Building the heap takes n pushes, and each of the at most `n - 1` rounds does a constant number of O(log n) heap operations.
- **Space:** O(n) for the heap.

## Pitfalls

- **Java's `PriorityQueue` is a min-heap.** Pass `Collections.reverseOrder()` to get the heaviest stone first.
- **Comparing `Integer` objects with `!=`** compares references and breaks above 127. Unbox into `int` variables first, as the solution does.
- **The pile can end empty.** Return `0` instead of calling `peek()` on an empty heap and unboxing `null`.

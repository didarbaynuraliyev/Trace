## How it works

1. `best(i)` is the most money from houses `i` to the end. Past the last house it's 0.
2. At house `i`, either skip it and take `best(i + 1)`, or rob it and take `nums[i] + best(i + 2)`, jumping over its neighbour.
3. Return the larger of the two. The answer is `best(0)`.

## Complexity

- **Time:** O(2ⁿ). Every call makes two more, and the number of calls grows like the Fibonacci numbers: on 100 houses `best(0)` makes about 2·10²¹ calls.
- **Space:** O(n) for the recursion, at most n + 1 calls deep.

## Compared with the best approach

It's the recurrence written down directly, so it's a good first step to say out loud. But it never remembers an answer: `best(i + 2)` is solved once from `best(i)` and again inside `best(i + 1)`, and the repeats multiply at every level. There are only n + 2 different questions, and the best approach answers each of them once.

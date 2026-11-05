## How it works

1. `best(i, tookFirst)` is the most money from houses `i` to the end, where `tookFirst` says whether house 0 was robbed. Past the last house it's 0.
2. If `i` is the last house and `tookFirst` is true, return 0: the last house touches house 0 round the circle, so it can't be robbed.
3. Otherwise either skip house `i`, `best(i + 1, tookFirst)`, or rob it, `nums[i] + best(i + 2, tookFirst || i == 0)`. Robbing house 0 is what turns the flag on.
4. Return the larger of the two. The answer is `best(0, false)`.

## Complexity

- **Time:** O(2ⁿ). Every call makes two more, and they overlap like the Fibonacci numbers: about 1.6·10²¹ calls for 100 houses.
- **Space:** O(n) for the recursion, at most n + 1 calls deep.

## Compared with the best approach

The flag is a correct way to remember the one extra rule of the circle, and the recursion says the rob-or-skip choice out loud. But it never remembers an answer: `best(i + 2, tookFirst)` is solved once from `best(i, tookFirst)` and again inside `best(i + 1, tookFirst)`, and the repeats multiply at every house. There are only about 2n different questions, and the best approach answers each of them once.

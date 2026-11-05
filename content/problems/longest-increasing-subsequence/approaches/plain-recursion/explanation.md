## How it works

1. `best(i, prev)` is the longest increasing subsequence that can still be built from `nums[i..]`, given that `nums[prev]` was the last value taken. `prev = -1` means nothing is taken yet.
2. Past the last number it's 0.
3. Always try skipping `nums[i]`: `skip = best(i + 1, prev)`.
4. If nothing is taken yet or `nums[prev] < nums[i]`, also try taking it: `1 + best(i + 1, i)`. Return the larger of the two.
5. The answer is `best(0, -1)`.

## Complexity

- **Time:** O(2ⁿ). Every number that may follow the last one taken splits the call in two, and nothing is remembered. An increasing array of n numbers needs 2ⁿ⁺¹ − 1 calls: about 2·10¹² for 40 numbers.
- **Space:** O(n) for the recursion, at most n + 1 calls deep.

## Compared with the best approach

It's the definition of a subsequence turned into code, so it's a good first thing to say out loud. But the same question comes back again and again: `best(5, 3)` is asked once for every increasing subsequence that ends at index 3, and each time its whole subtree runs again. There are only (n + 1)(n + 2)/2 different `(i, prev)` pairs, and caching them gives O(n²). Patience sorting goes further: it keeps one smallest tail per length and finds each number's place with a binary search.

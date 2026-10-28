## Intuition

Look at a single bit column. Every value that occurs twice contributes its bit to that column twice, so it adds an even number of 1s. Only the lone value can make a column's count of 1s odd. XOR computes exactly that: for every column it reports whether the number of 1s is odd.

Three facts make this work:

- `x ^ x = 0`: a value cancels its own copy.
- `x ^ 0 = x`: 0 is a neutral starting point.
- XOR is commutative and associative, so `5 ^ 9 ^ 2 ^ 9 ^ 5` equals `(5 ^ 5) ^ (9 ^ 9) ^ 2 = 2` even though the copies are far apart.

## Brute force

For each position, scan the whole array for another position with the same value. The first value that finds no partner is the answer. That is **O(n²)**: with `n = 3·10⁵` it is tens of billions of comparisons.

Counting occurrences in a hash map is **O(n)** time but needs **O(n)** extra memory, and sorting first is **O(n log n)**.

## XOR everything

1. Set `result = 0`.
2. For every `num`, do `result ^= num`.
3. Return `result`.

In `[5, 9, 2, 9, 5]` the running result goes `5, 12, 14, 7, 2`. The intermediate values look random, but each is just the XOR of the values still waiting for their partner, and at the end only `2` is left.

## Complexity

- **Time:** O(n), one pass with one XOR per element.
- **Space:** O(1), a single integer.

## Pitfalls

- **Negative numbers need no special case.** XOR works on the 32-bit two's-complement pattern, and a negative value cancels its copy just like a positive one.
- **The answer can be 0.** In `[0, 7, 7]` the sevens cancel and `result` stays 0. Don't treat 0 as "not found".
- **This only works because the others appear an even number of times.** If they appeared three times, XOR would not cancel them, and you would count bits modulo 3 instead.

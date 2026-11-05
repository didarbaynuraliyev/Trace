## How it works

1. Allocate `result` with `n + 1` slots, one spare slot in front, and start with `carry = 1`.
2. Walk from the last digit to the first: `total = digits[i] + carry`, write `total % 10` into `result[i + 1]`, and set `carry = total / 10`.
3. If `carry` is 0 at the end, the spare slot wasn't needed: return a copy of `result[1..n]`. Otherwise every digit was 9, so set `result[0] = 1` and return `result`.

This is ordinary long addition with `1` as the second number, so the same loop adds any two digit arrays.

## Complexity

- **Time:** O(n), always: the loop visits every digit even after the carry is used up, and the copy writes n more.
- **Space:** O(n): the `n + 1` array, plus a trimmed copy of length n when the sum doesn't grow.

## Compared with the best approach

The worst case is the same O(n), but this version always pays it: for `[2, 0, 2, 6]` it writes 8 digits into two new arrays, where carrying from the right changes one digit in place and returns. Once the carry dies at the first digit below 9, nothing to its left can change. Building a new array is still the right choice when the caller's array must stay untouched, or when you add two arbitrary numbers and can't know where the carry stops.

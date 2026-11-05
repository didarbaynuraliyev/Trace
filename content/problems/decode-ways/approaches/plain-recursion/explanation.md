## How it works

1. `count(i)` is the number of ways to decode the digits from position `i` to the end. Reaching the end (`i == s.length()`) means every digit was used, which is one complete decoding, so it returns 1.
2. A `'0'` can't start a letter, so `count(i)` returns 0 there.
3. Otherwise the first letter is the single digit `s[i]`, which leaves `count(i + 1)`, or the pair `s[i..i+2)` when it is at most 26, which leaves `count(i + 2)`. `ways` adds the two up. The answer is `count(0)`.

## Complexity

- **Time:** O(2ⁿ). Each call can make two more and nothing is remembered, so the calls grow like the Fibonacci numbers: about 1.1·10¹¹ calls for a 100-digit stress string that starts with 44 ones and twos. A string of 49 ones and twos, then `30`, then 49 more has the answer 0, yet it still takes about 5.3·10¹⁰ calls before every branch has died at the `30`.
- **Space:** O(n) for the recursion, at most n + 1 calls deep.

## Compared with the best approach

It's the recurrence written down directly, and a good first thing to say out loud. But `count(i + 2)` is solved once from `count(i)` and again inside `count(i + 1)`, and the repeats multiply at every level. There are only n + 1 different questions, and the best approach answers each of them once while keeping just the last two answers.

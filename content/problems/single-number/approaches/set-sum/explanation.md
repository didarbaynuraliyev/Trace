## How it works

1. Walk `nums` once. Add every `num` to `total`.
2. Also add `num` to the hash set `distinct`. If it wasn't there yet (`add` returns true), add it to `distinctTotal` too.
3. A paired value `x` contributes `2x` to `2 · distinctTotal` and `2x` to `total`, so it cancels. The lone value `y` contributes `2y` and `y`. So `2 · distinctTotal − total = y`.

## Complexity

- **Time:** O(n), one pass with an O(1) average set operation per number.
- **Space:** O(n): the set ends up holding every distinct value, about 1.5·10⁵ boxed `Integer`s at `n = 3·10⁵`.

## Compared with the best approach

It's linear and accepted, and the "count once, count twice, subtract" idea carries over to other problems. But it keeps every distinct value in memory, which is exactly what the follow-up asks you to avoid. It also needs an overflow argument: with values up to 10⁹, the sums reach about 3·10¹⁴, so they're `long`s. Plain `int`s would also work, because the arithmetic wraps modulo 2³² and the final answer fits in an `int`, but you have to know that. XOR never carries, so it has no overflow to reason about and needs one `int` instead of a set.

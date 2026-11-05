## How it works

1. Keep a hash set `unpaired` of values that are still waiting for their partner.
2. For each `num`, try `unpaired.remove(num)`. If it succeeds, this is the second copy and the pair is done.
3. If nothing was removed, this is the first copy: `add` it.
4. At the end every pair has come and gone, so the set holds exactly one value: the answer.

## Complexity

- **Time:** O(n), one pass with an O(1) average set operation per number.
- **Space:** O(n). If every first copy arrives before any second copy, the set holds `n / 2 + 1` values, about 1.5·10⁵ boxed `Integer`s at `n = 3·10⁵`.

## Compared with the best approach

It's the natural "remember what you've seen" answer, it's linear, and it's accepted. It also generalizes: a hash map of counts handles values that occur three times, where XOR alone doesn't. Here, though, the set is doing what XOR does for free. XOR is the same toggle (a second copy undoes the first) applied to the bits of one `int`, so it needs O(1) memory, which is what the follow-up asks for.

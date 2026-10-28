Start with a positive integer `n` and repeatedly replace it by the **sum of the squares of its digits**. For example, `86` becomes `8² + 6² = 100`, and `100` becomes `1² + 0² + 0² = 1`.

`n` is called **happy** if this process eventually reaches `1` (after which it stays at `1` forever). Some numbers never reach `1`; they keep going around the same group of numbers instead.

Return `true` if `n` is happy and `false` otherwise.

### Constraints

- `1 ≤ n ≤ 2³¹ - 1`

### Follow-up

Can you decide it with O(1) extra memory, without storing the numbers you have already seen?

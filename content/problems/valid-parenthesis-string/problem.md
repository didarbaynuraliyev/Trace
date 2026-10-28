You are given a string `s` made of the characters `'('`, `')'` and `'*'`. Each `'*'` is a wildcard: you may treat it as `'('`, as `')'`, or as nothing at all, and each star is decided on its own.

Return `true` if some choice for the stars turns `s` into a **balanced** bracket string, and `false` otherwise. A string is balanced when every `'('` is closed by a later `')'` and every `')'` closes an earlier `'('`. The empty string is balanced.

### Constraints

- `1 ≤ s.length ≤ 100`
- `s[i]` is `'('`, `')'` or `'*'`.

### Follow-up

Trying all three options for every star takes O(3ᵏ) time for `k` stars. Can you decide it in one pass with O(1) extra space?

You are given two strings, `s` and `t`. Find the **shortest substring of `s`** that contains every character of `t`, **counting repeats**: if `t` has two `A`s, the substring needs at least two `A`s. It may contain other characters too.

Return that substring. If no substring of `s` covers `t`, return the empty string `""`.

### Constraints

- `1 ≤ s.length ≤ 3·10⁵`
- `1 ≤ t.length ≤ 3·10⁵`
- `s` and `t` consist of English letters. Uppercase and lowercase are different characters.
- Whenever a valid substring exists, the shortest one is unique.

### Follow-up

Trying every start and extending to the right is O(n²). Can you find the answer in O(n + m) time?

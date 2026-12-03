You are given `text`, a string of lowercase letters and round brackets. Its brackets may not pair up: a `)` can appear with nothing open before it, and a `(` can be left open at the end.

Delete **as few brackets as possible** so that the brackets that remain are balanced, and return the resulting string. Letters are never deleted, and nothing is moved.

Brackets are balanced when, reading from left to right, the number of `)` read so far never exceeds the number of `(` read so far, and the two numbers are equal at the end. A string with no brackets at all is balanced, and so is the empty string.

Often several strings need the same smallest number of deletions. For `(a(b)c`, deleting the first `(` gives `a(b)c` and deleting the second gives `(ab)c`. Any of them is accepted.

### Constraints

- `1 ≤ text.length ≤ 2·10⁵`
- `text` contains only lowercase English letters, `(` and `)`.

### Follow-up

A stack of open positions solves this in O(n) time with O(n) extra memory. Can you do it with O(1) extra memory besides the string you return?

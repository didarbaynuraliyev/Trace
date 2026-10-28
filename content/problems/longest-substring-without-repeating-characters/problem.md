You are given a string `s`. Find the longest **substring** (a run of consecutive characters) in which every character appears at most once, and return its length.

Characters are compared exactly: `'a'` and `'A'` are different, and spaces and punctuation count as characters too.

### Constraints

- `0 ≤ s.length ≤ 3·10⁵`
- `s` can contain any character from the Unicode Basic Multilingual Plane (a single Java `char`): English letters, digits, spaces, punctuation, Cyrillic, Chinese and so on. Don't assume the alphabet is small.

### Follow-up

Checking every substring is O(n²) or worse. Can you do it in one pass, touching each character a constant number of times?

Build a word store that answers lookups in which some letters are left blank.

Implement the `WordDictionary` class:

- `WordDictionary()` creates an empty dictionary.
- `void addWord(String word)` stores `word`. Storing a word twice changes nothing.
- `boolean search(String word)` returns `true` if some stored word matches `word`, and `false` otherwise. A stored word matches when it has the same length and agrees with `word` at every position. A `'.'` in `word` is a wildcard: it agrees with any single letter, but it still stands for exactly one letter.

### Constraints

- `1 ≤ word.length ≤ 25`
- Words passed to `addWord` contain only lowercase English letters `a`–`z`.
- Words passed to `search` contain lowercase letters and at most `2` dots.
- At most `10⁵` calls in total.

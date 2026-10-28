A *trie* (also called a prefix tree) stores a set of strings so that both "is this exact word stored?" and "does any stored word begin with these letters?" can be answered quickly. Autocomplete boxes and spell checkers are built on top of one.

Implement the `Trie` class:

- `Trie()` creates an empty trie.
- `void insert(String word)` adds `word` to the trie. Adding a word that is already there changes nothing.
- `boolean search(String word)` returns `true` if `word` itself was inserted earlier, and `false` otherwise. Being the beginning of a longer stored word is not enough.
- `boolean startsWith(String prefix)` returns `true` if at least one inserted word begins with `prefix` (a word counts as beginning with itself), and `false` otherwise.

### Constraints

- `1 ≤ word.length, prefix.length ≤ 2000`
- `word` and `prefix` contain only lowercase English letters `a`–`z`.
- At most `10⁵` calls in total, and the inserted words add up to at most `10⁶` letters.
- Every call should run in time proportional to the length of its argument, no matter how many words are stored.

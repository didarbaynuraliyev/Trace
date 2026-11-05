## How it works

1. `addWord` appends the word to `words`, an `ArrayList`. Adding a word twice stores a second copy, which never changes an answer.
2. `search` loops over every stored word and returns `true` at the first one that `fits` the pattern, or `false` after the last one.
3. `fits(pattern, stored)` rejects a word of a different length, then walks both strings together. A dot agrees with any letter; any other letter must be equal.

## Complexity

- **Time:** O(1) amortized for `addWord`. O(N · L) for `search`, where N is the number of stored words: a search that finds nothing checks every one of them.
- **Space:** O(total letters added) for the list.

## Compared with the best approach

The code is short and obviously correct, and `addWord` couldn't be cheaper. But a search learns nothing from the words it has already rejected: with 4·10⁴ stored words, the stress test's 4·10⁴ searches make about 1.6·10⁹ word checks, while the trie follows one edge per fixed letter and visits about 1.9·10⁶ nodes in total. Splitting the words into buckets by length doesn't fix this, because every stored word in the stress test has 10 letters. A list is fine when there are only a few dozen words, or when searches are rare.

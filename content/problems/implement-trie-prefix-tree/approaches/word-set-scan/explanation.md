## How it works

1. `insert` adds the word to a `HashSet<String>`.
2. `search` is a single set lookup of the whole word.
3. `startsWith` can't look a prefix up, because the set only knows whole words. So it loops over every stored word and asks `word.startsWith(prefix)`. It returns `true` at the first match and `false` only after the last word.

## Complexity

- **Time:** O(L) for `insert` and `search`, to hash the word. O(N · L) for `startsWith`, where N is the number of stored words: a miss checks every one of them.
- **Space:** O(total letters inserted) for the stored words.

## Compared with the best approach

`insert` and `search` are as fast as the trie's, and the code is tiny. But every `startsWith` that finds nothing walks the whole set: with 5·10⁴ stored words, 5·10⁴ such calls make 2.5·10⁹ comparisons. It's fine when prefix queries are rare or the word list is small. The trie makes each one cost only the length of the prefix.

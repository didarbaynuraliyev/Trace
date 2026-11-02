## How it works

1. Keep two hash sets: `words` for whole words and `prefixes` for every beginning of every word.
2. `insert(word)` adds the word to `words`. Then it builds `word.substring(0, end)` for every `end` from 1 to L and adds each one to `prefixes`.
3. `search` is one lookup in `words`, and `startsWith` is one lookup in `prefixes`.

## Complexity

- **Time:** O(L²) per `insert`, because it builds L prefixes of lengths 1, 2, …, L. O(L) per `search` and `startsWith`, to hash the argument.
- **Space:** O(L²) per inserted word. A single 2000-letter word adds about 2·10⁶ letters of prefixes.

## Compared with the best approach

Queries are as fast as the trie's, and the code is short. The cost hides in `insert`: words that share a beginning each build their own copy of it, while a trie stores a shared prefix once. The large test here uses words of 6 to 12 letters, so it passes easily. At the limits, 500 words of 2000 letters, it would build about 10⁹ letters, against at most 10⁶ trie nodes.

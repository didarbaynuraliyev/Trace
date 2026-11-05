## How it works

1. For every word, add each of its beginnings, `word.substring(0, end)`, to the hash set `prefixes`, and the word itself to `remaining`.
2. Start a DFS from every cell with an empty `StringBuilder path`. In `dfs(r, c)`, stop if the cell is off the board or already on the path (`'#'`).
3. Append the cell's letter and build `text = path.toString()`. If `prefixes` doesn't contain `text`, no word continues this way, so stop.
4. If `remaining.remove(text)` succeeds, `text` is a word seen for the first time: add it to `found`. Removing it guarantees each word is reported once.
5. Mark the cell `'#'`, recurse into the four neighbours, restore the letter, and remove the last letter from `path`.

## Complexity

- **Time:** O(m · n · 4 · 3ᴸ⁻¹ · L). The walk is the same as the trie's, but every step copies the path into a new `String` and hashes it, which costs up to `L` letters instead of one pointer step. Storing the prefixes costs O(total letters · L).
- **Space:** O(total letters · L) on paper, because each prefix is a separate string: a word of length `L` stores 1 + 2 + … + L letters. With words of at most 10 letters that is small, and a trie node with 26 child slots weighs more than a short string, so in practice the two use similar memory.

## Compared with the best approach

It prunes the same dead ends as the trie without writing a trie class, and it is accepted: about 30 ms on the stress test, against the trie's 9 ms. The extra cost comes from two places. Every step pays for `toString()` and a hash of the whole path, about 7·10⁶ letters over 7.8·10⁵ steps on that test. And a set of strings can't forget a prefix once all words below it are found, so it keeps exploring branches the trie has already cut off: 1.34·10⁶ calls against the trie's 1.07·10⁶. It is a reasonable answer when you don't want to write a trie, as long as the words are short.

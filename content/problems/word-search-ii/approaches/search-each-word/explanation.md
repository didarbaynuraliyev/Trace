## How it works

1. Loop over `words`. For each `word`, call `exist(board, word)`, the classic single-word search, and add the word to `found` if it returns `true`.
2. `exist` tries every cell as a start with `search(r, c, 0)`.
3. `search` returns `true` once `index == word.length()`, and `false` if `(r, c)` is off the board or its letter differs from `word.charAt(index)`. Otherwise it writes `#` into the cell, tries the four neighbours with `index + 1`, and restores the letter.

Nothing is shared between words, so a word is never reported twice, but every word pays for its own walks.

## Complexity

- **Time:** O(W · m · n · 4 · 3ᴸ⁻¹) for `W` words of length at most `L`: one full single-word search per word.
- **Space:** O(L) for the recursion, besides the answer.

## Compared with the best approach

Words that share a beginning repeat the same walks: "stop" walks s → t again after "star" already did. The stress test takes this to the extreme: a 12 × 12 board of 124 a's and 20,400 words that each begin with 6 to 8 a's. Each word re-walks the same huge set of a-only paths, and all but 71 of them then fail at their first rare letter: about 4.4·10⁹ calls in total, around 9 seconds. The trie walks those shared beginnings once for all words, about 1.1·10⁶ calls. Searching word by word is still a fine choice for a handful of words, or when the words share almost no beginnings.

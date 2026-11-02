## How it works

1. For each word, copy its letters into a `char` array and sort it.
2. Turn the sorted letters back into a string: that is the key. `"tops"`, `"spot"` and `"pots"` all sort to `"opst"`.
3. Append the word to the list stored under that key. At the end, return all the lists in the map.

## Complexity

- **Time:** O(n · k log k), where `k` is the maximum word length: one sort per word.
- **Space:** O(n · k) for the keys and the grouped words.

## Compared with the best approach

It's the shortest version and the one most people think of first, so it's a fine interview answer. The only extra cost is the sort: about k log k ≈ 660 steps for a 100-letter word, where counting needs 100 increments and a scan of 26 slots. With words this short the difference is small, but it grows with longer words.

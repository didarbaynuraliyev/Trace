## Intuition

Anagrams are words that become equal once you ignore the order of their letters. So describe each word by something that ignores order: how many times each letter appears. `"tops"`, `"spot"` and `"pots"` all have one `o`, one `p`, one `s` and one `t`. Write those counts as a string, use it as a hash-map key, and each group collects itself.

## Hash map keyed by letter counts: O(n · k)

1. Create a map `groups` from key to a list of words.
2. For each word, count its letters in an `int[26]`.
3. Build the key by walking the counters from `a` to `z` and writing each nonzero one as its letter followed by its count. `"spot"` gives `"o1p1s1t1"`.
4. Append the word to `groups[key]`, creating an empty list the first time the key appears.
5. Return all the lists in the map.

With `["aab", "aba", "abb"]`, the first two both give `"a2b1"` and share a list, while `"abb"` gives `"a1b2"` and gets its own.

## Complexity

- **Time:** O(n · k), where `k` is the maximum word length: counting is O(k) per word, and building and hashing the key adds at most 26 letters plus their counts.
- **Space:** O(n · k) for the grouped words and their keys.

## Pitfalls

- **Make the key unambiguous.** Gluing the bare counts together fails: counts `a = 1, b = 11` and `a = 11, b = 1` both turn into `"111"` followed by the same 24 zeros. Writing the letter before each count (or a separator such as `#`) keeps different counts apart.
- **Don't use the `int[]` itself as the key.** Java arrays compare by identity, so every word would land in its own group. Convert the counts to a `String` first (`Arrays.toString(count)` works too).
- **Empty strings are anagrams of each other.** All their counters are 0, so their key is `""`, which is a perfectly valid map key.
- **Same letters isn't enough; counts matter too.** `"aab"` and `"abb"` use the same two letters, but their keys `"a2b1"` and `"a1b2"` differ, so they stay apart.

## Intuition

Anagrams are words that become equal once you ignore the order of their letters. So pick one *canonical* spelling per group, for example the letters in alphabetical order. `"tops"`, `"spot"` and `"pots"` all become `"opst"`. Use that canonical form as a hash-map key, and each group collects itself.

## Brute force: O(n² · k)

Take each ungrouped word and compare it against every other ungrouped word with an anagram check (letter counts). With `n = 10⁴` words that is up to 5·10⁷ pair checks, each costing O(k).

## Hash map keyed by sorted letters: O(n · k log k)

1. Create a map `groups` from key to a list of words.
2. For each word, copy its characters, sort them, and turn them back into a string: that is the key.
3. Append the word to `groups[key]`, creating an empty list the first time the key appears.
4. Return all the lists in the map.

With `["aab", "aba", "abb"]`, the first two both sort to `"aab"` and share a list, while `"abb"` gets its own key.

## Complexity

- **Time:** O(n · k log k), where `k` is the maximum word length: one sort per word, plus O(k) to hash the key.
- **Space:** O(n · k) for the keys and the grouped words.

## Pitfalls

- **Don't use the `char[]` itself as the key.** Java arrays compare by identity, so every word would land in its own group. Convert it to a `String` first.
- **Empty strings are anagrams of each other.** Their key is `""`, which is a perfectly valid map key.
- **Same letters isn't enough; counts matter too.** `"aab"` and `"abb"` contain the same set of letters, but their sorted keys differ, so they stay apart.
- **An O(n · k) variant:** build the key from letter counts, such as `"a2b1"`. Write each count next to its letter (or use a separator) so that different counts can never produce the same string.

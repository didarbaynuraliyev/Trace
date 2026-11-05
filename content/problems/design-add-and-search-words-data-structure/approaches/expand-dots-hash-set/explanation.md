## How it works

1. `addWord` puts the whole word into `words`, a `HashSet<String>`.
2. A hash set can only look up complete words, so `search` turns the pattern into a `char[]` and calls `expand(pattern, 0)`, which fills in the dots one at a time.
3. `expand` skips fixed letters. At a dot it writes each letter from `a` to `z` into that position and recurses, returning `true` as soon as one choice works. If none does, it puts the `'.'` back and returns `false`.
4. When every position holds a letter, it builds `new String(pattern)` and asks the set whether that word is stored.

## Complexity

- **Time:** O(L) for `addWord`. O(26ᵈ · L) for a search with `d` dots: up to 26ᵈ candidate words, each built and hashed in O(L). With at most 2 dots that is up to 676 lookups.
- **Space:** O(total letters added) for the set, plus O(L) for the pattern copy and the recursion.

## Compared with the best approach

Its worst case matches the trie's bound, O(26ᵈ · L), but it always pays the full price: a two-dot search that finds nothing builds and hashes all 676 candidates, even when no stored word comes close. The trie only follows letters that some stored word actually has at that position, and it walks the letters before a dot once instead of rehashing them for every candidate. On the stress test that is about 1.1·10⁷ lookups of 10-letter strings, against 1.9·10⁶ node visits in the trie. It is accepted, but the judge measures about 320 ms against the trie's 30 ms, and it only works because there are at most 2 dots: each extra dot multiplies the work by 26. It is a good choice when searches rarely contain dots and you want exact lookups to be a single hash.

## How it works

1. Put every list word into the hash set `unvisited`. If `endWord` isn't in it, return 0. Remove `beginWord`, so it can never be queued again.
2. Run a level-by-level BFS from `beginWord` with `length = 1`.
3. For each word taken from the queue, return `length` if it is `endWord`. Otherwise, for every position `i`, set `letters[i]` to each of `'a'` to `'z'` in turn and build the candidate string `next`.
4. `unvisited.remove(next)` succeeds only for a list word that hasn't been queued yet. Queue those words. A removed word is never found again, so the set doubles as the visited check.

## Complexity

- **Time:** O(26·N·L²). Each of up to `N` words builds 26 candidates per letter, `26·L` in all, and building and hashing each one costs O(L). At 5·10⁴ words of length 10 that is 1.3·10⁷ candidate strings.
- **Space:** O(N·L) for the set of words and the queue. Nothing is stored per pattern.

## Compared with the best approach

Both are accepted, and this one is lighter on memory: it stores the words once, while the buckets store `N·L` patterns of length `L`, O(N·L²). The price is time. For every letter it builds and hashes 26 strings, nearly all of them non-words, where the buckets do one lookup and read exactly the words that fit. That makes it O(26·N·L²) against O(N·L²), and it grows with the alphabet: with a large alphabet, say Unicode letters, it would be hopeless. It's a fine choice when memory is tight, or when you'd rather not build an index for a single query.

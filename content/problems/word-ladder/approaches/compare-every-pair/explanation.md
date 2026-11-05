## How it works

1. If `endWord` is not in `wordList`, return 0.
2. Run the same level-by-level BFS as the best approach: `queue` starts with `beginWord`, `visited` holds it, and `length = 1`.
3. For each word taken from the queue, return `length` if it is `endWord`. Otherwise walk the **whole** `wordList` and call `oneLetterApart(word, next)` on every entry. It compares letter by letter and stops as soon as it sees a second difference.
4. Every word that is one letter apart and not yet in `visited` is marked and queued. After each level, add 1 to `length`; if the queue runs dry, return 0.

## Complexity

- **Time:** O(N²·L). Every word the search reaches is compared with all `N` list words, at up to `L` letters each. When 5·10⁴ words are reachable, that is about 2.5·10⁹ comparisons.
- **Space:** O(N·L) for `visited` and the queue, at most `N` words of length `L`. There is no index of any kind.

## Compared with the best approach

This is the BFS with the most obvious way to find neighbours, and it builds no index at all. But almost every comparison is wasted: a word has a handful of neighbours among tens of thousands of list words, and the red cells in the animation are the comparisons that found nothing. The wildcard buckets answer "who is one letter away from this word?" with `L` lookups instead of a pass over the whole list. Comparing every pair is fine for a few hundred words, or when the word list changes between queries and an index would go stale.

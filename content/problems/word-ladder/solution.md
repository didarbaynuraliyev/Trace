## Intuition

Treat every word as a node and connect two words when they differ in exactly one letter. A ladder is then a path from `beginWord` to `endWord`, and the shortest ladder is the shortest path. Every step costs the same, so breadth-first search finds it: BFS visits words in order of how many changes they are from the start, so the first time it takes `endWord` off the queue, that distance is the minimum.

The real work is finding a word's neighbours quickly. Two words are neighbours exactly when they become equal after replacing the same position with `*`: `cot` and `cut` both turn into `c*t`. So group the words by these patterns once, and a word's neighbours are simply the other words in its `L` buckets.

## Brute force: compare every pair

Run the same BFS, but find the neighbours of each word by comparing it letter by letter with every word in the list. Each comparison costs O(L), and every word that is reached gets compared with all `N` words, so this is **O(N²·L)**. With 5·10⁴ words that is billions of character comparisons.

## BFS over wildcard buckets

1. If `endWord` is not in `wordList`, return 0, since the last word of a ladder must come from the list.
2. For every list word and every position `i`, put the word into the bucket for its pattern with position `i` replaced by `*`.
3. Start a BFS with `beginWord` in the queue and in `visited`, and `length = 1`.
4. Process the queue one level at a time. For each word taken off the queue:
   - if it is `endWord`, return `length`;
   - otherwise, for each of its patterns, queue every unvisited word in that bucket, then delete the bucket.
5. After each level, add 1 to `length`. If the queue empties first, return 0.

In the first example `cat` looks up `c*t` and finds `cot` and `cut`. `cot` then finds `dot` through `*ot` and `cog` through `co*`, and `dot` finds `dog` through `do*`. `dog` comes off the queue at length 4.

Deleting a bucket after its first use is safe because every word in it is visited at that point. It also guarantees each bucket is scanned only once.

## Complexity

- **Time:** O(N·L²). There are `N·L` patterns, and building or hashing each one takes O(L). Because each bucket is scanned once, the BFS adds no more than that.
- **Space:** O(N·L²) for the buckets, which store `N·L` patterns of length `L`, plus O(N·L) for the queue and the visited set.

## Pitfalls

- **Count words, not steps.** `cat → cot` is a ladder of 2 words, so `length` starts at 1 for `beginWord` alone.
- **Check `endWord` against the list.** If it isn't there, the answer is 0 even when it is one letter away from `beginWord`.
- **Mark words visited when you queue them**, not when you take them off the queue. Otherwise the same word can be queued many times from different neighbours.
- **`beginWord` may or may not be in the list.** Put it in `visited` at the start so it is never queued a second time.

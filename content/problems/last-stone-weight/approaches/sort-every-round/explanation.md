## How it works

1. Copy all stone weights into a mutable `List<Integer> pile`.
2. While `pile.size() > 1`, call `Collections.sort(pile)` so the two heaviest stones sit at the last two indices.
3. Remove `heaviest` and `second` from the back. If `heaviest != second`, append `heaviest - second` to the end and repeat.
4. Return the single remaining stone, or `0` if `pile` is empty.

## Complexity

- **Time:** O(n² log n). Each smash removes at least one stone, so up to `n − 1` rounds each run an O(n log n) sort over the remaining pile.
- **Space:** O(n) for `pile` and TimSort's scratch buffer.

## Compared with the best approach

With `n ≤ 30`, re-sorting every round takes only a few hundred operations and needs zero data-structure ceremony, making it a fast first pass in a timed interview. Still, appending a single leftover stone leaves the rest of `pile` already sorted, so sorting from scratch throws away known order every round; a max-heap maintains the top two stones in O(log n) per smash for O(n log n) total time.

## How it works

1. Any sequence of merges leaves a slot holding the position-wise maximum of some group of the original triplets, and any group can be merged into one slot.
2. To equal the target, the group needs one triplet that supplies `target[0]`, one for `target[1]` and one for `target[2]`. Those three alone give the same maximum, so at most three triplets are ever needed.
3. So try every combination `i ≤ j ≤ k`, with repeats so that single triplets and pairs are covered too. Build `merged[p] = max(triplets[i][p], triplets[j][p], triplets[k][p])` and return `true` as soon as `merged` equals `target`. If no combination works, return `false`.

## Complexity

- **Time:** O(n³). There are n·(n + 1)·(n + 2)/6 combinations, about 1.7·10¹⁴ at `n = 10⁵`. It is accepted here only because every test has at most 4 triplets. Trying every *subset* instead would be even worse: O(2ⁿ · n).
- **Space:** O(1), just the three values of `merged`.

## Compared with the best approach

The "three triplets are enough" observation is the first half of the greedy insight. The second half is that a triplet with any value above the target can never take part, and every other triplet can be merged in without harm. Once you see that, there is nothing left to choose: the greedy merges every safe triplet in one pass. The brute force still tries every combination that contains an overshooting triplet, even though each of them is doomed. It is a fine way to check answers on a handful of triplets, and nothing more.

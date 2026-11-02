## How it works

Test every combination of three positions `i < j < k`. Whenever `nums[i] + nums[j] + nums[k] == 0`, sort those three values into `[triple[0], triple[1], triple[2]]` so rearrangements look identical, and insert the list into a `LinkedHashSet` `found` to drop duplicates before converting `found` to a list.

## Complexity

- **Time:** O(n³). There are `n·(n − 1)·(n − 2)/6` triples—about `4.5·10⁹` checks at `n = 3000`.
- **Space:** O(1) extra beyond the set `found`, which holds at most as many entries as the returned answer.

## Compared with the best approach

Brute force neither prunes impossible sums nor skips equal values early, so it tests billions of triples and repeatedly rediscovers the same triplet from duplicate elements. Sorting once in O(n log n) turns the inner two loops into one O(n) two-pointer sweep and lets equal neighbours be skipped in place without a deduplication set.

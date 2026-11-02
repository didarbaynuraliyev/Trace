## How it works

1. If the lengths differ, return `false`.
2. Copy both strings into `char` arrays and sort them.
3. Anagrams contain the same letters the same number of times, so they sort to the same spelling. Return whether the two sorted arrays are equal.

## Complexity

- **Time:** O(n log n) for the two sorts. The final comparison is O(n).
- **Space:** O(n) for the two `char` arrays, since Java strings can't be sorted in place.

## Compared with the best approach

It's the shortest correct answer and easy to explain, so it's a fine first solution in an interview. But it does more work than needed: sorting puts every letter in order, when all you need is how many of each letter there are. Counting into an `int[26]` gets that in one pass, with no sort and no copies.

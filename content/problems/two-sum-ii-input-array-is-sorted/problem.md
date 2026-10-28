You are given an integer array `numbers` that is already sorted from smallest to largest, and an integer `target`. Exactly one pair of **different positions** holds values that add up to `target`.

Return that pair as **1-based** positions `[index1, index2]` with `index1 < index2`. Apart from the returned array, your solution may only use a constant amount of extra memory.

### Constraints

- `2 ≤ numbers.length ≤ 3·10⁵`
- `-10⁹ ≤ numbers[i] ≤ 10⁹`
- `numbers` is sorted in non-decreasing order.
- `-2·10⁹ ≤ target ≤ 2·10⁹`
- Exactly one valid answer exists.

### Follow-up

A hash map finds the pair in O(n) time but O(n) memory. How can the sorted order replace the map?

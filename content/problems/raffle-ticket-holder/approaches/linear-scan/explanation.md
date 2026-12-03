## How it works

The constructor only stores `tickets`. Each `holder(ticket)` call adds up the counts from person 0 onward in `seen` and returns the first `person` for whom `ticket <= seen`: that person's block is the first one to reach the ticket.

## Complexity

- **Time:** O(1) setup and O(n) per call. With 2·10⁵ people and 2·10⁵ draws that land in the second half of the list, that is about 3·10¹⁰ additions, several seconds.
- **Space:** O(1) beyond the array it was given.

## Compared with the best approach

It recomputes the same running totals on every call. Storing them once in the constructor costs O(n) memory and turns each call into a binary search over a sorted array, O(log n) instead of O(n). The scan is still a fine answer when there are only a handful of draws, or when the counts change between draws, since then the stored totals would go stale.

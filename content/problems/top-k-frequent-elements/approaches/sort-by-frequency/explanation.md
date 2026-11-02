## How it works

1. Count every value with a hash map.
2. Copy the distinct values into a list.
3. Sort that list by count, largest first.
4. The first `k` entries are the answer.

## Complexity

- **Time:** O(n log n). Counting is O(n). Sorting the d distinct values is O(d log d), and d can be as large as n.
- **Space:** O(n) for the map and the list.

## Compared with the best approach

It's the most direct idea, and it's accepted. But a sort can only learn the order by comparing two counts at a time, so it pays a log factor: ranking 10⁵ distinct values takes around 1.7·10⁶ comparisons. Bucket sort uses each count as an index and compares nothing. Sorting is still a fine first answer in an interview: it's short and obviously correct.

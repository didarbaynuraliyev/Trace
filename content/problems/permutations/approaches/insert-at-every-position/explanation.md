## How it works

1. Start `result` with one empty ordering.
2. For each `num`, build a new list `next`: for every `partial` ordering in `result` and every `pos` from `0` to `partial.size()`, copy `partial`, insert `num` at `pos` and add the copy to `next`.
3. Replace `result` with `next`. After the round for the k-th number, `result` holds all k! orderings of the first k numbers, so after the last round it holds all `n!`.

## Complexity

- **Time:** O(n · n!). Round k builds k! lists of length k, so the rounds write 1·1! + 2·2! + … + n·n! = (n + 1)! − 1 numbers in total, 5,039 at `n = 6`.
- **Space:** O(n!) besides the output. The last round reads all (n − 1)! orderings of length n − 1 while it builds the answer: 120 lists of 5 numbers at `n = 6`.

## Compared with the best approach

It ties on time and needs no recursion, but it works level by level instead of depth first. It holds a whole level of shorter orderings in memory, and the 153 shorter orderings it builds at `n = 6` are thrown away, while the used[] search keeps a single path of at most `n` numbers. Each insertion into the middle of a list also shifts the numbers after it. It's still the clearest way to see where n! comes from: every round multiplies the count by the number of gaps.

## Intuition

A subset is fully described by `n` yes/no answers, one per element. With `[3, 5, 9]`, the answers *yes, no, yes* describe `[3, 9]`. So the subsets are exactly the leaves of a binary decision tree of depth `n`: at level `i` you decide about `nums[i]`, and each root-to-leaf path is one subset. Walking that tree depth first, while keeping the current choices in a single list, lists every subset once.

## Brute force

Counting with a bitmask from `0` to `2ⁿ − 1` and reading bit `i` as "take `nums[i]`" also works and has the same cost. There is no asymptotically faster method, because the answer itself has `2ⁿ` subsets with `n/2` elements on average. The recursive version is worth knowing because the same shape solves the rest of this section.

## Backtracking on take / skip

1. `backtrack(index, path)` handles the decision about `nums[index]`.
2. If `index == n`, all decisions are made: store a copy of `path`.
3. Otherwise **take** `nums[index]`: append it and recurse with `index + 1`.
4. **Undo** the choice by removing the last element, then recurse with `index + 1` again to **skip** it.

The path is shared by all calls. Every append is matched by a removal, so when a call returns the path looks exactly as it did when the call started.

## Complexity

- **Time:** O(n · 2ⁿ). The tree has `2ⁿ` leaves and `2ⁿ − 1` inner calls, and each leaf copies up to `n` numbers.
- **Space:** O(n) for the recursion depth and the path, not counting the output.

## Pitfalls

- **Store a copy.** `result.add(path)` stores the shared list itself, and later removals empty it. Use `new ArrayList<>(path)`.
- **Undo before the second branch.** Without `path.remove`, the "skip" branch still contains the number you meant to leave out.
- **The empty subset counts.** It is the leaf where every answer was "no".

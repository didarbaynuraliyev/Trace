## Intuition

A copy of `subRoot` inside `root` must start at some node of `root`. So split the problem in two: walk over every node of `root` as a candidate start, and from each candidate run the Same Tree check, comparing both trees in lockstep. The first candidate that passes is the answer.

## Brute force

Serialize the subtree under every node of `root` from scratch and compare each string with the serialization of `subRoot`. Building the string for every subtree separately costs O(n²) on a chain, on top of the comparisons. The recursion below never builds anything. A failed lockstep comparison usually stops at the first node.

## Try every start with a lockstep check

1. If `root` is `null`, there is nothing to search: return `false`.
2. If `sameTree(root, subRoot)`, the copy starts here: return `true`.
3. Otherwise search `root.left`, and only if that fails, `root.right`.

`sameTree(a, b)` returns `true` when both are `null`, `false` when exactly one is `null` or the values differ, and otherwise `sameTree(a.left, b.left) && sameTree(a.right, b.right)`.

In `[5,3,8,1,4,null,9,null,null,2]` with `subRoot = [3,1,4]`, the candidate 3 matches 3, 1 and 4, but then finds an extra child 2 under 4. The comparison fails because a subtree must include all descendants, not just the top part.

**Faster follow-up:** serialize both trees in preorder with markers for missing children and a separator around every value (for example `,3,1,#,#,4,#,#`). Then `subRoot` is a subtree exactly when its string occurs inside the string of `root`. With KMP or the Z-algorithm that check takes O(n + m).

## Complexity

- **Time:** O(n·m) in the worst case, for example when both trees are made of the same repeated value and almost every comparison runs deep. Typical inputs fail fast.
- **Space:** O(h) for the two nested recursions, where `h` is the height of `root`.

## Pitfalls

- **Top part only.** Matching the first few levels isn't enough. The copy's leaves must also be leaves in `root`, which the both-`null` check enforces.
- **Don't stop after one failed start.** Equal values can appear in many places, as in `[2,2,2,null,null,2]`, and only one of them may be a full copy.
- **Separators in the serialization approach.** Without them, the values `2` and `12` can produce false matches.

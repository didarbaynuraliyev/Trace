## Intuition

Both lists are sorted, so the smallest node that hasn't been placed yet is always at the front of one of them. Compare the two fronts, move the smaller one to the end of the answer, and repeat. It is the same step as the merge in merge sort, only with arrows instead of array slots.

## Brute force: O((m + n) log(m + n))

Copy every value into an array, sort it, and build a fresh list from the sorted values. It works, but it ignores that the inputs are already sorted, allocates m + n new nodes, and pays for a sort the problem doesn't need.

## Dummy head and tail pointer

Keep a `tail` pointer to the last node of the merged list. To avoid a special case for the very first node, start with a placeholder `dummy` node and set `tail = dummy`.

1. While both lists are non-empty, compare `list1.val` and `list2.val`.
2. Point `tail.next` at the smaller front and advance that list by one node.
3. Move `tail` to the node you just attached.
4. When one list runs out, the other one is already sorted and everything in it is at least `tail.val`, so attach it in one assignment.
5. Return `dummy.next`.

With `list1 = [1, 4, 8, 9]` and `list2 = [2, 3, 6]`, the loop places 1, 2, 3, 4 and 6. Then list2 is empty, and the single assignment `tail.next = list1` attaches 8 → 9.

## Complexity

- **Time:** O(m + n). Every iteration places one node, and the leftover chain is attached in O(1).
- **Space:** O(1). Only the placeholder node and a few pointers; the answer reuses the input nodes. The recursive version uses O(m + n) stack.

## Pitfalls

- **Return `dummy.next`, not `dummy`.** The placeholder is not part of the answer.
- **Don't forget the leftovers.** The loop stops as soon as one list is empty, so the remainder of the other list must still be attached.
- **Use `<=` or `<` consistently.** Either works for the values, but `<=` keeps equal nodes from `list1` first, which makes the merge stable.
- **Empty inputs.** If one or both lists are `null`, the loop never runs and the remainder step does all the work.

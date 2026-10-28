## Intuition

Every list is sorted, so the smallest value not merged yet always sits at the **front** of one of the lists. At any moment there are at most `k` candidates, one per list. A min-heap keeps those candidates and hands back the smallest in O(log k). After a node is taken, only its own list has a new front, so exactly one node goes back into the heap.

## Brute force: merge one list at a time, O(k·N)

Merge the first two lists, then merge the result with the third, and so on, using the two-list merge from "Merge Two Sorted Lists". It is correct, but the merged list grows with every round and gets walked again each time. With 2·10⁴ lists of 10 nodes, that is about 2·10⁹ steps.

(Collecting all values, sorting them and building a new list runs in O(N log N), but it creates new nodes instead of reusing them.)

## Min-heap of list fronts

1. Offer the head of every non-empty list to a min-heap ordered by `val`.
2. Keep a dummy node and a `tail` pointer.
3. While the heap is not empty: poll the smallest node, link it after `tail`, move `tail` onto it, and offer `node.next` if there is one.
4. Return `dummy.next`.

For `[[2, 5, 9], [1, 6], [3, 4, 8]]` the heap starts as `{2, 1, 3}`. Poll 1 (list B) and offer 6; the heap is `{2, 3, 6}`. Poll 2 (list A) and offer 5, and so on until all eight nodes are linked.

Pairwise merging (merge lists 1+2, 3+4, … and repeat on the halves) reaches the same O(N log k) without a heap.

## Complexity

- **Time:** O(N log k). Each of the `N` nodes is offered and polled once, and the heap never holds more than `k` nodes.
- **Space:** O(k) for the heap. The answer reuses the input nodes.

## Pitfalls

- **Skip empty lists.** Offering `null` to a `PriorityQueue` throws a `NullPointerException`.
- **Compare with `Integer.compare(a.val, b.val)`.** `a.val - b.val` is fine for these values, but it overflows in general and is a bad habit.
- **Empty input.** `lists` can have length 0 or contain only empty lists; the dummy node makes both return `null` without special cases.

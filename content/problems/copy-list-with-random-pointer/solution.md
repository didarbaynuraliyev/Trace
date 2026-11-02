## Intuition

Copying the values and the `next` chain is a normal list walk. The hard part is `random`: when you create the copy of node `A`, the node that `A.random` points to might lie further ahead, and values can repeat so a value lookup cannot identify which node it is.

What you need is an O(1) way to jump from any original node `X` straight to its copy `X′`. Instead of storing `X → X′` in a hash map, you can park `X′` directly behind `X` in the list itself so `X′` is always `X.next`.

## Interleaving in three passes

1. **Weave (`A → A′ → B → B′ → …`).** Walk the originals (`curr = curr.next.next` after inserting) and splice a brand-new `copy = new Node(curr.val)` immediately after each `curr`. Now every original node's copy sits one `.next` hop away.
2. **Wire `random` pointers.** Walk the originals again. Whenever `curr.random != null`, its copy is `curr.random.next`, so set `curr.next.random = curr.random.next`. Because `next` pointers have not been separated yet, forward and backward targets work identically.
3. **Unweave.** Save `copyHead = head.next`, then walk one pair at a time: restore `curr.next = copy.next` on the original list and link `copy.next = curr.next == null ? null : curr.next.next` on the copy list. Return `copyHead`.

For `[[4, 2], [9, 0], [2, null], [7, 1]]`, pass 1 builds `4 → 4′ → 9 → 9′ → 2 → 2′ → 7 → 7′`. In pass 2, `4.random` is `2`, so `4′.random` becomes `2.next = 2′`. Pass 3 unzips the two chains and leaves the input list untouched.

## Complexity

- **Time:** O(n). Three linear passes over the list, doing O(1) pointer work per node.
- **Space:** O(1) extra. Only a few pointer variables besides the `n` new nodes required for the answer.

## Pitfalls

- **Wire all `random` pointers before unweaving.** Unweaving in the same loop breaks `curr.random.next` for backward `random` links whose originals were already restored.
- **Restore the original list.** Leaving `curr.next` pointing into the copy list tangles the two lists together and corrupts the caller's input.
- **Don't look nodes up by value.** In `[[5, 2], [5, 0], [5, null]]` all values are 5; only pointer identity distinguishes the three nodes.
- **Guard `head == null` and `curr.random == null`.** Accessing `.next` on `null` throws a `NullPointerException`.

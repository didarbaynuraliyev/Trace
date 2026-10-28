## Intuition

Copying the values and the `next` chain is a normal list walk. The hard part is `random`: when you create the copy of node A, the node that `A.random` points to might be further down the list and not copied yet. Even if it is copied, you need a way to get from "the original target" to "the copy of that target". Values can repeat, so the value alone doesn't identify a node.

So split the work: first make all the copies and record which copy belongs to which original, then wire the arrows.

## Brute force: O(n²)

Turn every `random` into a position: for each node, walk from the head until you reach its random target and count the steps. Build the copies in an array and connect `copies[i].random = copies[position]`. Finding each position costs O(n), so the whole thing is **O(n²)**, which is far too slow for 2·10⁵ nodes.

## Hash map from original to copy

1. **Pass 1.** Walk the list and, for every node, store `node → new Node(node.val)` in a `HashMap`. The map is keyed by node identity, so equal values don't collide.
2. **Pass 2.** Walk again. For each `node`, take `copy = copies.get(node)` and set
   - `copy.next = copies.get(node.next)`
   - `copy.random = copies.get(node.random)`

   Because every node got its copy in pass 1, each lookup succeeds, even when the random target lies ahead. `copies.get(null)` returns `null`, so the last node's `next` and missing randoms need no special case.
3. Return `copies.get(head)`.

For `[[4, 2], [9, 0], [2, null], [7, 1]]`, pass 1 creates 4′, 9′, 2′ and 7′. In pass 2, 4.random is the node 2 further ahead, and the map already knows its copy, 2′.

## Interleaving: O(1) extra space

The map's only job is to answer "where is the copy of X?". You can store that answer in the list itself:

1. **Weave.** Insert each copy directly after its original: `A → A′ → B → B′ → …`. Now the copy of any node `X` is simply `X.next`.
2. **Randoms.** For each original `A`, set `A.next.random = A.random == null ? null : A.random.next`. `A.random.next` is the copy of `A`'s target.
3. **Unweave.** Walk the woven list and restore `A.next = A′.next`, while linking `A′.next = A′.next.next`. This separates the two lists and leaves the original exactly as it was.

This is still O(n) time but needs only O(1) space besides the new nodes. The price is that the input is temporarily modified, which is fine as long as step 3 restores it.

## Complexity

- **Time:** O(n) for both approaches: a constant number of passes over the list.
- **Space:** O(n) for the map version; O(1) extra for interleaving (the n new nodes are the answer, so they don't count).

## Pitfalls

- **Don't set `random` during the first pass.** The target's copy may not exist yet.
- **Don't look nodes up by value.** In `[[5, 2], [5, 0], [5, null]]` all values are 5; only node identity tells the targets apart.
- **Never point into the original.** `copy.random = node.random` compiles and looks right, but it links the copy to an old node. The judge rejects any answer that shares nodes with the input.
- **Interleaving: restore the original.** Forgetting to unweave leaves both lists tangled together.

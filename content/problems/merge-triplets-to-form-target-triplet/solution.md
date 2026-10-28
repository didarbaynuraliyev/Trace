## Intuition

A merge replaces values by maxima, so values never decrease. Two consequences follow.

- A triplet with **any** value above the target's value in the same position is useless. Whatever it is merged into inherits that too-large value, and nothing can ever lower it again.
- Every other triplet is **safe**: all of its values are at most the target's, so merging it in can't overshoot anything.

So the question becomes: if you merge *all* the safe triplets together, do you get exactly the target?

## Brute force

Try every subset of triplets, merge each subset, and check whether the result equals the target. That is **O(2ⁿ · n)** time, hopeless beyond a few dozen triplets. Simulating random sequences of merges is no better.

## Greedy: merge every safe triplet

1. Start with `merged = [0, 0, 0]`. All values are at least 1, so this is below everything.
2. For each triplet, skip it if `t[k] > target[k]` for some position `k`.
3. Otherwise set `merged[k] = max(merged[k], t[k])` for all three positions.
4. Return whether `merged` equals `target`.

The merges are real operations: merge the safe triplets one after another into the same slot, and that slot ends up holding `merged`.

**Why merging every safe triplet is safe.** Merging a safe triplet only raises values up to at most the target, so it can't spoil a position that is already correct, and it may fix one that isn't. The merged result of *all* safe triplets is therefore the largest triplet you can build without overshooting. If even that misses the target in some position, then no safe triplet has the target's value in that position, and no subset can do better. If it matches, you're done.

In the second example, the only triplet with a 4 in front is `[4, 1, 5]`, whose 5 overshoots the target `[4, 4, 4]`. The safe triplets give `merged = [2, 4, 3]`, which falls short, so the answer is `false`.

## Complexity

- **Time:** O(n), one pass with constant work per triplet.
- **Space:** O(1), the three values of `merged`.

## Pitfalls

- **Discard a triplet if *any* value overshoots.** Using its in-range values while ignoring the bad one isn't allowed, because a merge always takes all three positions at once.
- **Don't merge unsafe triplets "just to get one value".** In the second example, `[4, 1, 5]` would supply the 4 but also a 5 that can never be undone.
- **Equality per position is what matters.** Equivalently, you can keep three booleans: does some safe triplet hit `target[0]`, `target[1]`, `target[2]`?

## Intuition

The routes from `p` and `q` up to the root join at one node. Seen from that node, the two targets are either on different sides, or the node is one of the targets and the other hangs below it. Every node higher up is on both routes too, but it sees both targets on the *same* side. So ask every subtree one question: *does it contain `p`, `q`, or both?*

A post-order walk answers the question bottom-up. Each call returns one node to its parent:

- `null` if its subtree holds neither target,
- the target it found if it holds exactly one,
- the answer if both targets are already inside.

The parent only has to combine two such reports.

## One post-order walk

1. If `root` is `null`, `p` or `q`, return `root`. A target ends the search on its branch: if the other target is below it, the target itself is the answer, and if not, the parent still needs to hear that one target was found.
2. Ask the left subtree and the right subtree.
3. If both returned a node, `p` is on one side and `q` on the other, so `root` is the answer.
4. Otherwise return whichever side returned a node, or `null` if neither did.

Once the answer is found, every ancestor above it hears a node from one side and `null` from the other, so the answer travels up to the root unchanged.

With `[10, 4, 15, 12, 8, null, 3, null, null, 1, 7, 11]`, `p = 12` and `q = 7`: the left subtree of 4 returns 12, and the right subtree returns 7 (passed up by 8). 4 hears from both sides and returns itself. 10 then hears 4 from the left and `null` from the right, and returns 4.

## Complexity

- **Time:** O(n). Every node is visited at most once.
- **Space:** O(h) for the call stack, where h is the height: about log n for a balanced tree, n for a single path.

**Why recursion is allowed here.** The constraints allow a single path of 10⁵ nodes, so the recursion can go 10⁵ calls deep. This judge runs your code on a thread with a 256 MB stack, which handles that depth with room to spare, and one of the stress tests is exactly such a path. On a default Java thread stack (usually 512 KB to 1 MB) the same code typically overflows somewhere around 10⁴ levels, well short of 10⁵. If you can't control the stack size, use the iterative parent-map approach instead: it costs O(n) memory but never recurses. Say this out loud in an interview, because it shows you know where the O(h) goes.

## Variant: parent pointers and no root

Sometimes every node has a `parent` field and you are handed only `p` and `q`. Then walking up from each node gives two linked lists that end at the same root, and the answer is the first node they share, like two linked lists that merge:

1. Start `a = p` and `b = q`.
2. Move both one step up per round. When `a` falls off the top, restart it at `q`; when `b` falls off, restart it at `p`.
3. Stop when `a == b`.

Each pointer walks its own path and then the other one, so both cover the same total distance, `depth(p) + depth(q)`, and they arrive at the shared part at the same moment. That's O(h) time and O(1) extra space. An equivalent version measures both depths first, lifts the deeper node by the difference, then moves both up together until they meet.

## Pitfalls

- **A target can be the answer.** When `root` is `p`, return it immediately, even though `q` may be below. Searching on and requiring two separate finds would miss example 2, where 1 hangs under 8.
- **Compare nodes, not values.** The method receives the actual nodes, so `root == p` is exact. Here values are distinct, so comparing values happens to work, but it breaks as soon as values repeat.
- **Return the node, not a boolean.** A call that only says "found something" can't pass the answer up once the targets have met. Returning the node itself covers all three cases: nothing, one target, or the answer.
- **This is not the search-tree version.** Comparing values with the current node to pick a direction only works when the tree is ordered. Here you must search both sides.

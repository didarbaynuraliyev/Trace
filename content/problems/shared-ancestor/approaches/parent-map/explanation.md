## How it works

1. `mapParents` runs a breadth-first walk from the root and records `parent[child] = node` for every child it reaches. It stops as soon as both `p` and `q` have an entry.
2. Climb from `p` to the root and put every node on the way, `p` included, into `ancestorsOfP`.
3. Climb from `q`. The first node that is already in `ancestorsOfP` is where the two routes join, so return it.

## Complexity

- **Time:** O(n). The walk reaches each node at most once, and each climb is at most h steps.
- **Space:** O(n). The parent map holds an entry for every node the walk reaches, up to all 10⁵, and on a single path the ancestor set holds up to 10⁵ nodes as well.

## Compared with the best approach

It runs in the same O(n) time and never recurses, so it is the safe choice when the stack is small and the tree can be deep. The price is memory: a map entry for every node instead of the post-order walk's O(h) call stack. It is also the natural first step toward the parent-pointer variant: once every node knows its parent, finding the answer is two climbs.

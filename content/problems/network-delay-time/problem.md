A network has `n` nodes labelled `1` to `n`. Each entry `times[i] = [u, v, w]` is a one-way link: a signal that leaves node `u` arrives at node `v` exactly `w` time units later.

At time `0` node `k` sends a signal, and every node forwards it along all of its outgoing links the moment it first receives it. Return the time at which the **last** node receives the signal. If at least one node can never receive it, return `-1`.

### Constraints

- `1 ≤ k ≤ n ≤ 2·10⁴`
- `1 ≤ times.length ≤ 2·10⁵`
- `1 ≤ u, v ≤ n` and `u ≠ v`
- `0 ≤ w ≤ 100`
- No two links share the same pair `(u, v)`.

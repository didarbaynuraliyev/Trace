Design a class `Codec` that turns a binary tree into a string and back:

- `serialize(root)` returns a string that describes the whole tree: every value and the exact shape.
- `deserialize(data)` takes such a string and rebuilds an identical tree, returning its root.

The judge calls the two methods on **separate** `Codec` objects and checks that `deserialize(serialize(root))` has the same shape and the same values as `root`. Everything the decoder needs must therefore be inside the string. The format is entirely up to you.

Trees are written in level order, with `null` for a missing child; the expected output of each test is the input tree itself.

### Constraints

- `0 ≤ number of nodes ≤ 10⁵`
- `-1000 ≤ Node.val ≤ 1000`

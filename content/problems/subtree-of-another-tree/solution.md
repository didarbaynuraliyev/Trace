## Intuition

Testing `sameTree(node, subRoot)` at every node of `root` takes O(n · m) time when values repeat across the tree, for the same reason naive substring search takes O(n · m) on `"aaaa…ab"`.

You can turn tree matching into **sequence matching** if the flattened sequence uniquely encodes every subtree's shape and leaves. Plain preorder values aren't enough—`[3, 1, 4]` and `[3, 1, 4, null, null, 2]` start the same way—but recording an explicit sentinel (`#` / `NULL_MARK`) for **every missing child** fixes both problems:

- Left vs right children can never be confused.
- Every leaf writes two sentinels (`#, #`), so a candidate in `root` with an extra descendant writes a number instead of `#` and fails to match.

Once `root` (`2n + 1` tokens) and `subRoot` (`2m + 1` tokens) are serialized into `List<Integer>` token lists, `subRoot` is a subtree of `root` if and only if `pattern` appears as a contiguous slice of `text`, which **Knuth–Morris–Pratt (KMP)** checks in guaranteed O(n + m) time.

## Preorder tokens + KMP

1. **Serialize both trees.** `serialize(node, out)` appends `NULL_MARK` (`Integer.MIN_VALUE`, outside `-10⁴..10⁴`) when `node == null`; otherwise it appends `node.val`, then recurses on `node.left` and `node.right`.
2. **Build `lps` on `pattern`.** `lps[q]` stores the length of the longest proper prefix of `pattern[0..q]` that is also a suffix, computed in at most `2 · pattern.size()` steps.
3. **Scan `text` with KMP.** Advance `i` and `j` on token matches; on a mismatch with `j > 0`, fall back to `j = lps[j - 1]` without ever moving `i` backward. Return `true` as soon as `j == pattern.size()`.

For `root = [5, 3, 8, 1, 4, null, 9]` and `subRoot = [3, 1, 4]`:
- `text` is `[5, 3, 1, #, #, 4, #, #, 8, #, 9, #, #]`
- `pattern` is `[3, 1, #, #, 4, #, #]`, which matches `text[1..7]`.
If `4` had an extra left child `2`, `text` would contain `4, 2, #, #, #` where `pattern` expects `4, #, #`, rejecting it immediately.

## Complexity

- **Time:** O(n + m). Serialization produces `2n + 1` and `2m + 1` tokens, `lps` takes O(m), and the KMP scan takes O(n + m) even on all-equal trees.
- **Space:** O(n + m) for `text`, `pattern`, `lps`, and recursion stack.

## Pitfalls

- **Include `null` markers.** Without them, `[1, 2]` and `[1, null, 2]` produce the same preorder values, and internal prefixes match even when extra children hang below.
- **Serialize into tokens (or prefix every string value with a delimiter).** Using integer tokens avoids string-boundary bugs completely; if you serialize to a `String` instead, write `,2` rather than `2,` so `"2,#,#"` cannot match the tail of `"12,#,#"`.
- **Don't rely on `String.contains` for O(n + m).** Java's `String.indexOf` uses a naive scan with O(n · m) worst-case time on repetitive strings; KMP guarantees linear time.

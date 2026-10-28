The string `s` is made only of the six bracket characters `(`, `)`, `[`, `]`, `{` and `}`. Return `true` if the brackets are **properly balanced**, and `false` otherwise.

Balanced means:

- Every opening bracket is eventually closed by a closing bracket **of the same kind**.
- Brackets close in the reverse order they were opened: a group that starts inside another group must also end inside it, so `([)]` is not balanced.
- No closing bracket appears without an open bracket waiting for it.

### Constraints

- `1 ≤ s.length ≤ 2·10⁵`
- `s` contains only the characters `()[]{}`.

### Follow-up

Repeatedly deleting adjacent pairs like `()` until nothing changes is correct but O(n²) on deeply nested input. Can you decide it in one pass?

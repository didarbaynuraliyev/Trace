## How it works

Start `current = s`. In each pass, walk `current` and build `next` by skipping any adjacent matching pair `()`, `[]` or `{}` and copying every other character. Stop as soon as a pass produces `next.length() == current.length()`, and return `current.isEmpty()`.

## Complexity

- **Time:** O(n²). On deeply nested input like `((((…))))`, only the single innermost pair disappears per pass, taking `n/2` passes of average length `n/2`—about `5·10⁹` character steps at `n = 2·10⁵`.
- **Space:** O(n). Each pass allocates a new `StringBuilder` and `String` up to length `n`.

## Compared with the best approach

Repeated pair deletion captures the grammar definition of balanced brackets directly, which makes it easy to reason about on paper. Its weakness is re-copying every outer bracket on pass after pass while waiting for inner brackets to collapse; a stack holds those outer brackets in place and resolves the whole string in one O(n) pass.

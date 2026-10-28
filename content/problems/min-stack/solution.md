## Intuition

A stack only ever changes at the top. So the minimum "at" any entry, meaning the minimum of that entry and everything beneath it, never changes while the entry is in the stack. Store it right next to the value and `getMin` becomes a lookup.

## Brute force: O(n) getMin

Keep a plain stack and scan it on every `getMin`. With 1.5·10⁵ pushes followed by 1.5·10⁵ `getMin` calls, that's about 2·10¹⁰ steps.

## Stack of pairs

Every push stores `(val, min(val, current minimum))`:

- `push(5)` stores `(5, 5)`
- `push(2)` stores `(2, 2)`
- `push(7)` stores `(7, 2)`

`getMin` reads the second half of the top pair. Popping `(7, 2)` reveals `(2, 2)`, which still knows its own minimum.

## Complexity

- **Time:** O(1) for every operation.
- **Space:** O(n): one extra number per element.

## Pitfalls

- **Ties:** pushing the current minimum again must store it again; `(2, 2)` then `(2, 2)`. A separate "min stack" that only pushes on a strictly smaller value breaks after a pop.
- **Use `Math.min`, not subtraction tricks,** to avoid overflow with values near `±2³¹`.
- **Return `int`, not `Integer`:** comparing boxed values with `==` fails above 127.

## Intuition

Each number leads to exactly one next number, so the process walks along a fixed path. The values can't grow forever: a number with `d` digits leads to at most `81·d`, so anything with 4 or more digits drops below where it started, and everything ends up below 1000. A path through finitely many values must eventually revisit one. From then on it repeats a loop forever.

So there are only two outcomes: the path reaches `1` (whose next number is `1` again), or it falls into a loop that doesn't contain `1`. Telling them apart is cycle detection.

## Brute force: remember what you've seen

Keep a `HashSet` of every number visited. Step forward until you see `1` (happy) or a number already in the set (a loop, so not happy).

For `15`: 15, 26, 40, 16, 37, 58, 89, 145, 42, 20, 4, **16**: 16 is already in the set, so the answer is `false`. This is O(log n) time but also uses memory for the set.

## Slow and fast pointers

Treat the sequence like a linked list in which `next(x)` is the pointer. Move `slow` one step and `fast` two steps at a time.

- If the path reaches `1`, `fast` gets there first and stays there, because `next(1) = 1`.
- If the path loops without `1`, both pointers end up inside the loop. Each round, `fast` closes the gap by one step, so it catches `slow` exactly.

Stop when `fast == 1` or `fast == slow`, and return `fast == 1`.

`next(x)` peels off digits: `digit = x % 10`, add `digit²`, `x /= 10`, until `x` is 0.

## Complexity

- **Time:** O(log n). The first step costs O(log n) for the digits of `n`; after it every value is below 1000, so the walk to the loop and around it takes a constant number of steps.
- **Space:** O(1): two integers. (The set version also stays small, because every value after the first is below 1000, but it needs that extra argument.)

## Pitfalls

- **Infinite loops:** a plain `while (n != 1)` never stops for unhappy numbers.
- **Starting `slow` and `fast` at the same value** makes the loop condition `slow != fast` false right away. Start `fast` one step ahead (or use a `do … while`).
- **Check `fast`, not `slow`, for 1.** `fast` reaches 1 first, and `slow` might still be behind when the loop stops.
- **Digits of a number:** use `% 10` and `/ 10`; converting to a string works but is slower and allocates.

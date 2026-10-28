## Intuition

Speeds alone don't tell you who catches whom, but **arrival times** do. Give every car the time it would need on an empty road, `(target - position) / speed`. Now look at a car and the fleet directly in front of it:

- If the car would arrive **no later** than that fleet, it must catch the fleet by the target. After that it is stuck behind it and arrives exactly when the fleet does, so it merges.
- If it would arrive **later**, it never catches up and becomes the leader of a new fleet.

A car is only affected by cars ahead of it, so handle the cars from the one nearest the target backwards.

## Brute force: O(n²)

For every car, look at every car in front of it. If any of them has an arrival time greater than or equal to its own, it ends up in someone else's fleet. Otherwise it leads a fleet. That's about n²/2 comparisons, which is far too slow for `3·10⁵` cars.

## Sort, then a stack of arrival times

1. Sort the cars by position, **nearest the target first**.
2. For each car, compute `arrival = (double) (target - position) / speed`.
3. Keep a stack with the arrival time of each fleet's leader. If the stack is empty or `arrival > top`, push `arrival`: the car leads a new fleet. Otherwise it joins the fleet on top, and nothing changes.
4. The number of fleets is the size of the stack.

With target 12 and the cars sorted as 9, 8, 6, 4, 2, 0, the arrival times are 3, 2, 3, 8, 2.5, 12. Only 3, 8 and 12 are pushed, so 3 fleets arrive. The pushed times always increase, so in fact only the top is ever read. A single variable holding "the slowest arrival time so far" would do the same job.

## Complexity

- **Time:** O(n log n) for the sort. The scan afterwards is O(n).
- **Space:** O(n) for the sorted copy and the stack.

## Pitfalls

- **Use floating-point division.** `(target - position) / speed` in `int` arithmetic rounds down: with target 10, a car at 0 with speed 3 (3.33 h) and a car at 4 with speed 2 (3 h) would both get 3 and wrongly merge. Doubles are safe here, because dividing exact integers is correctly rounded, so equal fractions always produce equal doubles and different ones never collide at these sizes. Comparing `a/b` and `c/d` as `a·d` and `c·b` in `long` avoids floating point entirely.
- **A tie merges.** Use `arrival > top` to start a new fleet. Two cars that meet exactly at the target are one fleet.
- **Sort by position, not by arrival time.** The order on the road decides who can block whom.

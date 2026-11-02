## Intuition

Speeds alone don't tell you who catches whom, but **arrival times** do. Give every car the time it would need on an empty road, `(target - position) / speed`. Now look at a car and the fleet directly in front of it:

- If the car would arrive **no later** than that fleet, it must catch the fleet by the target. After that it is stuck behind it and arrives exactly when the fleet does, so it merges.
- If it would arrive **later**, it never catches up and becomes the leader of a new fleet.

A car is only affected by cars ahead of it, so handle the cars from the one nearest the target backwards.

## Sort, then track the slowest arrival time

1. Pair `(position[i], speed[i])` into `cars` and sort by position, **nearest the target first**.
2. Keep `fleets = 0` and `slowest = 0`, the arrival time of the fleet most recently formed ahead.
3. For each car, compute `arrival = (double) (target - car[0]) / car[1]`. Since `position[i] < target`, every `arrival` is strictly positive, so the front car always exceeds `slowest = 0`.
4. If `arrival > slowest`, the car never catches the fleet ahead: increment `fleets` and update `slowest = arrival`. Otherwise it merges into that fleet and `slowest` stays unchanged.

With target 12 and the cars sorted at miles 9, 8, 6, 4, 2, 0, the empty-road arrival times are 3, 2, 3, 8, 2.5, 12. Only 3, 8 and 12 exceed `slowest`, so 3 fleets arrive. Because fleet arrival times strictly increase as we scan backwards, no stack is needed—only the latest leader's time matters.

## Complexity

- **Time:** O(n log n) for sorting `cars`. The scan afterwards is O(n).
- **Space:** O(n) for the sorted `cars` array, and O(1) extra space during the scan.

## Pitfalls

- **Use floating-point division.** `(target - position) / speed` in `int` arithmetic rounds down: with target 10, a car at 0 with speed 3 (3.33 h) and a car at 4 with speed 2 (3 h) would both get 3 and wrongly merge. Doubles are safe here, because dividing exact integers is correctly rounded, so equal fractions always produce equal doubles and different ones never collide at these sizes. Comparing `a/b` and `c/d` as `a·d` and `c·b` in `long` avoids floating point entirely.
- **A tie merges.** Use `arrival > slowest` to start a new fleet. Two cars that meet exactly at the target are one fleet.
- **Sort by position, not by arrival time.** The order on the road decides who can block whom.

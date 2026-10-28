## Intuition

Airports are nodes and tickets are directed edges. A trip that uses every ticket exactly once is a path that walks every edge once: an **Eulerian path**, starting at JFK.

The greedy idea of always flying to the alphabetically smallest destination is almost right. It only goes wrong when it walks into a dead end too early, like flying JFK → BOS in the first example while five tickets are still unused. But a dead end is useful information: if nothing leaves an airport, the trip has to **end** there. So instead of undoing the move, record that airport as the last stop and keep using the remaining tickets from the airports before it. Those detours get spliced in ahead of it.

## Brute force: backtracking

Try destinations in alphabetical order with a DFS, mark tickets as used, and undo a choice when the trip gets stuck before all tickets are used. The first complete trip found is the answer. It works, but every dead end forces an undo and a re-search, and with many repeated tickets the search can walk into the same dead ends over and over. Removing and re-inserting tickets in sorted lists also adds an O(E) cost per step.

## Hierholzer's algorithm with a stack

1. Map each airport to a min-heap of its destinations, so the smallest unused one is always on top.
2. Push `"JFK"` onto a stack.
3. While the stack isn't empty, look at the airport on top:
   - If it still has an unused ticket, take the smallest destination out of its heap and push it.
   - Otherwise pop it and add it to the **front** of the itinerary.
4. Return the itinerary.

In the first example the stack goes JFK, BOS. BOS has no tickets, so it is popped first and becomes the last stop. The search continues from JFK: LAX, ORD, DEN, ORD, JFK. Now every ticket is used, so the stack unwinds and those airports are written in front of BOS: `JFK LAX ORD DEN ORD JFK BOS`.

An airport is popped only when all of its tickets are used, so it can never be needed again later in the trip. That is why writing it in front of everything popped so far is always correct.

## Complexity

- **Time:** O(E log E). Each ticket is pushed into and popped from a heap once.
- **Space:** O(E) for the heaps, the stack and the itinerary.

## Pitfalls

- **Add to the front.** Airports are popped in reverse trip order: build the list with `addFirst`, or append and reverse at the end.
- **Duplicate tickets** are separate tickets. Use a heap or sorted list that keeps duplicates, not a set.
- **Airports with no departures** are missing from the map, so handle a `null` heap.
- **Don't backtrack when greedy gets stuck.** The dead end is exactly where the trip ends.

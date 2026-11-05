## How it works

1. Group the tickets by departure airport into `flights`, and sort each list so destinations are tried in alphabetical order.
2. `fly(airport, left)` extends `route`, which starts as `["JFK"]`. If `left` is 0, every ticket is used: return `true`.
3. Otherwise try each unused destination in order: remove it from the list, append it to `route` and recurse. If the recursion succeeds, stop. If not, undo the flight: drop it from `route` and put the ticket back at the same position.
4. If no ticket works, return `false`, so the caller tries its own next option. Choices are tried smallest first, so the first complete route found is the smallest one.

## Complexity

- **Time:** O(E · ∏ dᵥ!), where dᵥ is the number of tickets leaving airport v. The search may try each airport's tickets in every order, each attempt is a path of up to E flights, and every remove and re-insert also shifts the rest of a sorted list. A bad case is k airports in a row, each with a side trip whose name sorts after the next airport. The search always flies on to the next airport first and only finds out at the very end that a side trip was skipped, so it makes 2ᵏ⁺² − 3 calls: about 5·10³⁰ for 300 tickets.
- **Space:** O(E) for the ticket lists, the route and up to E + 1 nested calls.

## Compared with the best approach

Backtracking is the natural first idea, and on small inputs like these tests it's accepted. But it treats a dead end as a mistake to undo, so it can fly and unfly the same tickets an exponential number of times. Hierholzer's algorithm notices that a dead end can only be the last stop of the trip: it writes that airport at the back of the itinerary and carries on from the airport before it, so every ticket is used exactly once and nothing is ever undone.

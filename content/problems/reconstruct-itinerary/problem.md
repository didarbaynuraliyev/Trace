You are given a pile of plane `tickets`, where `tickets[i] = [from, to]` is a one-way flight from airport `from` to airport `to`. All of them belong to one traveller who started the trip at `"JFK"`.

Rebuild the trip: return the list of airports visited, in order, starting at `"JFK"` and using **every ticket exactly once**. If several trips use all the tickets, return the one that is smallest in lexicographic order when the airports are compared one by one (so `["JFK", "ATL", …]` comes before `["JFK", "BOS", …]`).

### Constraints

- `1 ≤ tickets.length ≤ 300`
- `from` and `to` are three uppercase English letters, and `from ≠ to`.
- The same ticket may appear more than once.
- At least one trip uses all the tickets.

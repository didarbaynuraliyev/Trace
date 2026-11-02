## How it works

Choose every possible `buy` day and pair it with every later `sell` day (`sell > buy`). Update `best = Math.max(best, prices[sell] - prices[buy])`, starting `best` at `0` so unprofitable markets return `0`.

## Complexity

- **Time:** O(n²). There are `n·(n − 1)/2` buy/sell pairs—about `4.5·10¹⁰` checks at `n = 3·10⁵`.
- **Space:** O(1). Only `best` and the two loop indices.

## Compared with the best approach

Brute force tests a sell day against *every* earlier buy day, even ones that are strictly pricier than an earlier low. Remembering only `minPrice`—the cheapest buy day seen so far—answers the best trade ending on each sell day in O(1), collapsing the whole search to one O(n) pass.

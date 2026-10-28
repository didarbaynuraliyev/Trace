There are `n` cities numbered `0` to `n - 1`. Each entry `flights[i] = [from, to, price]` is a one-way flight from city `from` to city `to` that costs `price`.

You start in city `src` and want to reach city `dst`, changing planes in **at most `k`** intermediate cities (so a route may use at most `k + 1` flights). Return the lowest total price of such a route, or `-1` if no route with at most `k` stops exists.

### Constraints

- `2 ≤ n ≤ 100`
- `0 ≤ flights.length ≤ n · (n - 1) / 2`
- `0 ≤ from, to < n` and `from ≠ to`
- `1 ≤ price ≤ 10⁴`
- There is at most one flight from any city to any other city.
- `0 ≤ src, dst, k < n` and `src ≠ dst`

A studio has **one room** and a list of booking requests. Request `i` wants the room from time `start[i]` until time `end[i]` and pays `fee[i]` if you accept it.

Two accepted requests may not use the room at the same time. A booking that ends at time `t` frees the room exactly at `t`, so another booking may start at `t`.

Accept any set of requests that never overlap and return the **largest total fee** you can earn. The total can be larger than an `int` can hold, so return it as a `long`.

### Constraints

- `1 ≤ n ≤ 2·10⁵`, where `n` is the length of `start`, `end` and `fee`
- `0 ≤ start[i] < end[i] ≤ 10⁹`
- `1 ≤ fee[i] ≤ 10⁹`

### Follow-up

Comparing every request with every earlier one takes O(n²). Can you decide each request in O(log n)?

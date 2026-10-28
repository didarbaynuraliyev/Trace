Build a fixed-size key → value cache that, when it runs out of room, throws away the entry that has gone unused the longest (the *least recently used* one).

Implement the `LRUCache` class:

- `LRUCache(int capacity)` creates an empty cache that holds at most `capacity` entries.
- `int get(int key)` returns the value stored for `key`, or `-1` if the key is not in the cache. A successful `get` counts as using the key.
- `void put(int key, int value)` stores `value` under `key`, replacing any old value. This also counts as using the key. If `key` is new and the cache is already full, first remove the least recently used entry.

Both `get` and `put` must run in O(1) average time.

### Constraints

- `1 ≤ capacity ≤ 10⁵`
- `0 ≤ key ≤ 10⁶`
- `0 ≤ value ≤ 10⁹`
- At most `2·10⁵` calls to `get` and `put` in total.

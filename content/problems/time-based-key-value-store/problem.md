Build a key-value store that remembers **every version** of a key, each stamped with the time it was written, and can answer "what was this key's value at time `t`?".

Implement the `TimeMap` class:

- `TimeMap()` creates an empty store.
- `void set(String key, String value, int timestamp)` records that `key` had `value` from time `timestamp` on.
- `String get(String key, int timestamp)` returns the value of the latest version of `key` whose timestamp is **at most** `timestamp`. If `key` has no such version (it was never set, or only set later), return the empty string `""`.

### Constraints

- `1 ≤ key.length, value.length ≤ 100`; keys and values consist of lowercase English letters and digits.
- `1 ≤ timestamp ≤ 10⁷`
- For any single key, the timestamps passed to `set` are **strictly increasing**.
- At most `2·10⁵` calls to `set` and `get` in total.

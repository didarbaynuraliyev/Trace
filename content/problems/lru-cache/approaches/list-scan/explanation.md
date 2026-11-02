## How it works

1. Store `key → value` in a `HashMap<Integer, Integer>` (`values`) and keep keys in recency order inside an `ArrayList<Integer>` (`order`), oldest at index `0` and newest at the end.
2. On `get(key)`, look up `values.get(key)`. On a hit, call `order.remove(Integer.valueOf(key))` and `order.add(key)` to move `key` to the back.
3. On `put(key, value)`, if `key` already exists, overwrite its value and move `key` to the back of `order`. Otherwise, if `values.size() == capacity`, evict `oldest = order.remove(0)` from both structures before inserting the new pair.

## Complexity

- **Time:** O(capacity) per operation. `order.remove(Integer.valueOf(key))` scans `order` linearly and shifts subsequent elements, and `order.remove(0)` shifts `capacity − 1` entries. With `capacity = 10⁵` and `2·10⁵` operations, that reaches ~`10¹⁰` array operations.
- **Space:** O(capacity). One map entry and one list slot per cached key.

## Compared with the best approach

An `ArrayList` avoids writing `Node` pointer logic, so it makes a quick prototype for tiny caches (`capacity ≤ 32`). To make removal from the middle and front O(1), `order` must be a **doubly linked list** whose node references are stored directly inside the hash map.

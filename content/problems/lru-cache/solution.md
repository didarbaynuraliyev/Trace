## Intuition

The cache needs two things at once: find a key fast, and know which key was used longest ago. A hash map does the first. For the second, keep the entries in a list ordered by last use, oldest on the left and newest on the right. Every `get` or `put` moves its entry to the right end, so the entry at the left end is always the one to evict.

Moving an entry out of the middle of a list is only cheap if the list is **doubly** linked and you already hold the node. So the map stores node references, not values: the map finds the node in O(1), and the node's `prev` and `next` let you cut it out in O(1).

## Brute force: O(capacity) per operation

Keep the map plus an ordinary list of keys in recency order (or a timestamp per key). Moving a key to the end means searching for it in the list, and evicting by timestamp means scanning for the smallest one. Either way some operations cost O(capacity). With a capacity of 10⁵ and 2·10⁵ calls that adds up to billions of steps.

## Hash map + doubly linked list

Use two dummy nodes, `head` and `tail`, so every real node always has neighbours on both sides and no `null` checks are needed. Each node stores its key, its value, `prev` and `next`.

- **`unlink(node)`**: `node.prev.next = node.next` and `node.next.prev = node.prev`.
- **`append(node)`**: put it between `tail.prev` and `tail`.

Then:

- **`get(key)`**: no node → `-1`. Otherwise unlink it, append it and return its value.
- **`put(key, value)`**, key exists: update the value, unlink, append.
- **`put(key, value)`**, new key: if the cache is full, the node after `head` is the least recently used. Unlink it and remove **its key** from the map. Then create the new node, add it to the map and append it.

With capacity 3 after `put(1, 7)`, `put(2, 4)`, `put(3, 9)` the list is `1 2 3`. `get(1)` moves 1 to the end: `2 3 1`. Now `put(4, 6)` evicts 2, not 1.

## Complexity

- **Time:** O(1) for `get` and `put`: one hash lookup plus a constant number of pointer changes.
- **Space:** O(capacity) for the map and the list.

## Pitfalls

- **Store the key in the node.** On eviction you only have the node, and you need its key to remove it from the map.
- **`put` on an existing key is a use.** Update the value *and* move the node, and don't evict anything, because the size does not change.
- **Evict before inserting.** Checking the size after adding the new node evicts one entry too many, or even the new one.
- **`LinkedHashMap` with access order** does all of this for you in Java. It passes the tests, but interviewers usually want the structure built by hand.

## How it works

1. Subclass `LinkedHashMap<Integer, Integer>` with the constructor `(capacity, 0.75f, true)`. Passing `accessOrder = true` tells `LinkedHashMap` to move an entry to the tail of its internal doubly linked list on every `get` and `put`.
2. Override `removeEldestEntry` to return `size() > capacity`, which automatically unlinks and deletes the head entry whenever an insertion exceeds `capacity`.
3. Delegate `get` to `cache.getOrDefault(key, -1)` and `put` to `cache.put(key, value)`.

## Complexity

- **Time:** O(1) average per `get` and `put`. Under the hood, `LinkedHashMap` threads `before` and `after` pointers through its hash-table nodes—the exact same data structure as the manual solution.
- **Space:** O(capacity). At most `capacity + 1` linked hash entries exist momentarily before `removeEldestEntry` evicts one.

## Compared with the best approach

In production Java code, `LinkedHashMap` is the right tool—fewer lines, battle-tested, and identical O(1) time and O(capacity) space. In an interview, however, "implement `LRUCache`" is specifically testing whether you can design and wire the hash map + doubly linked list yourself, so handing the whole problem to the standard library skips the core question unless the interviewer asks for a library follow-up.

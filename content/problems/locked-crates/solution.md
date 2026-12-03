## Intuition

Opening crates never hurts: it only adds coins, keys and crates. So the answer is simply everything you can ever open, and the only question is how to find it without wasted work.

A crate can be opened when two things are true: you hold it, and it is open or you hold its key. Those two facts become true at known moments. You get a crate at the start or when it comes out of another crate. You get a key when you open the crate it lies in. So check a crate exactly at those moments, and the instant both conditions hold, put it in a queue of crates ready to open.

## Queue + "have crate" and "have key" flags

Keep `haveCrate`, `haveKey` and `queued` for every crate, and a queue `ready`.

1. `offer(c)` adds crate `c` to `ready` if you hold it, it isn't queued yet, and it is unlocked or you hold its key. `queued` makes sure no crate is opened twice.
2. Mark each starting crate as held and offer it.
3. While `ready` isn't empty, take a crate and add its coins. For each key inside, set `haveKey` and offer that crate. For each inner crate, set `haveCrate` and offer it.

In the first example crate 1 is held from the start but locked, so it waits. Opening crate 0 hands over its key, and the offer for crate 1 succeeds right then. Crate 3 comes out of crate 1 still locked and waits again, until crate 2 hands over its key.

The order works both ways: in the third example the key to crate 1 arrives first and is kept, and crate 1 opens the moment it comes out of crate 2.

## Complexity

- **Time:** O(n + total keys + total inner crates). Every crate enters the queue at most once, and every key and inner crate is looked at once, when its holder is opened.
- **Space:** O(n) for the three flag arrays and the queue.

## Pitfalls

- **A key without its crate is not wasted.** Remember it in `haveKey`. The crate may still turn up later.
- **Offer on both events.** Offering only when a crate arrives misses crates you already hold when their key shows up, and the other way round.
- **Never open a crate twice.** An unlocked crate whose key you find later would otherwise be queued again. That's why `offer` checks `queued`.
- **A key to a crate you can't reach doesn't help.** Crates that are never held, or that sit inside a crate that stays shut, add nothing.

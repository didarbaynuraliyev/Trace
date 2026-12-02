## How the reference is built

One algorithm covers all four stages, so the code never has to be rewritten between them: **smooth weighted round robin**. Every backend keeps a running score `current`, starting at 0. Each call to `next()`:

1. adds each healthy backend's weight to its score and sums the weights,
2. picks the backend with the highest score, the earliest one on a tie,
3. subtracts the total weight from the winner's score.

With equal weights this is plain round robin, which is why stage 1 still passes after stage 3. With `a=5, b=1, c=1` the scores go:

| call | scores before the pick | pick |
|---|---|---|
| 1 | a 5, b 1, c 1 | a |
| 2 | a 3, b 2, c 2 | a |
| 3 | a 1, b 3, c 3 | b |
| 4 | a 6, b −3, c 4 | a |
| 5 | a 4, b −2, c 5 | c |
| 6 | a 9, b −1, c −1 | a |
| 7 | a 7, b 0, c 0 | a |

After seven calls every score is 0 again, so the pattern repeats exactly and the shares are exact over every full cycle.

## Health

`markDown` and `markUp` flip a flag. If the flag really changes, every score goes back to 0, which is how "the rotation starts over" is implemented in one line. Without the reset, scores built up while a backend was healthy would keep steering picks after it left, and the order would stop matching stage 2.

## Concurrency

`next()` reads and writes every score, so it is a read-modify-write over the whole array. The reference makes the three public methods `synchronized`. That is the honest answer in an interview: the critical section is a loop over a few backends, the lock is uncontended most of the time, and anything cleverer (a lock-free index, per-backend atomics) breaks down as soon as the choice depends on all the scores at once.

If the interviewer pushes on throughput, the usual follow-up is to give each request thread its own balancer state, or to precompute one weighted cycle into an array and hand out positions from an `AtomicLong`. Both trade exactness after a health change for speed, so say that out loud.

## Edge cases the hidden checks cover

- **Big weights.** Two weights of 1.5 billion sum to more than `Integer.MAX_VALUE`. The scores and the total are `long`.
- **The only backend comes back.** After `NoBackendAvailableException`, `markUp` must make `next()` work again.
- **The same objects.** `next()` returns the `Backend` instances it was given, not copies.
- **A heavy backend goes down.** It gets nothing, however large its score was.

## What to say while you build it

- State the tie rule before you code it: "earliest in the list wins a tie".
- Ask what "starts over" means when health changes. The tests pick one answer; in a real round, agreeing on it is part of the exercise.
- Before stage 4, say which state is shared and which lock guards it.

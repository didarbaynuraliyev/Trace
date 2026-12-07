## How the reference is built

One algorithm covers the first three stages, so the code never has to be rewritten between them: **smooth weighted round robin**. Every backend keeps a running score `current`, starting at 0. Each call to `next()`:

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

`markDown` and `markUp` go through one private `apply(health)` that flips flags. If any flag really changes, every score goes back to 0, which is how "the rotation starts over" is implemented in one line. Without the reset, scores built up while a backend was healthy would keep steering picks after it left, and the order would stop matching stage 2.

## Slow health checks

In Node.js a synchronous method is atomic for free: nothing else can run in the middle of `next()`, so it needs no lock, and the shares stay exact however many async callers take turns. The races in stage 4 all come from the `await` inside `refresh`:

```ts
async refresh(check: HealthCheck): Promise<void> {
    const ticket = ++this.refreshes;
    const answers = await Promise.all(this.backends.map((backend) => this.ask(check, backend)));
    if (ticket !== this.refreshes) {
        return;
    }
    this.apply(new Map(answers.map((healthy, i) => [i, healthy])));
}
```

- **All at once, applied together.** `map` starts every check before the first `await`, and `Promise.all` waits for the last answer. Marking each backend as its answer arrives would let `next()` see a half-applied refresh.
- **One failure is one answer.** `ask` wraps each check in `try`/`catch` around `await check(backend)`, which catches a rejection and a synchronous throw alike, and turns both into `false`. A bare `Promise.all(checks)` rejects as soon as any check fails, so the whole refresh would be lost and `refresh` itself would reject.
- **The newest refresh wins.** The ticket is taken before the `await` and compared after it. If another refresh started while this one waited, its answers are newer, so this one returns without touching anything. This is the same idea as a version number on a cache entry or a sequence number on a message.

## Edge cases the hidden checks cover

- **Big weights.** Numbers are doubles, exact up to 2⁵³, so weights in the trillions and their sums are still exact. In Java the same check needs `long`.
- **The only backend comes back.** After `NoBackendAvailableError`, `markUp` must make `next()` work again.
- **The same objects.** `next()` returns the `Backend` instances it was given, not copies.
- **A heavy backend goes down.** It gets nothing, however large its score was.
- **A refresh that changes nothing** keeps the rotation where it was.
- **A check that throws before returning a promise**, and a refresh where every check fails: both count as down, and `refresh` still resolves.

## What to say while you build it

- State the tie rule before you code it: "earliest in the list wins a tie".
- Ask what "starts over" means when health changes. The tests pick one answer; in a real round, agreeing on it is part of the exercise.
- Before stage 4, say what can run while `refresh` waits, and which state it reads before the `await` and uses after it.
- Ask what should happen when `markDown` is called while a refresh is waiting. The reference lets the refresh overwrite it when it applies; an alternative is to drop a refresh that started before the last manual mark. Both are defensible, so say which you pick.

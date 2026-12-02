## How the reference is built

The breaker keeps three pieces of state:

- `failures`: failures in a row while closed,
- `openUntil`: the `Instant` the open period ends, or `null` while closed,
- `trialRunning`: whether the one half-open trial call is in progress.

`state()` is derived, not stored. `openUntil == null` is closed, a deadline still in the future is open, and a deadline that has passed is half-open. That is why time can move on without anything waking up, and why reading the state never starts a trial.

## One call, three steps

```java
boolean trial = admit();
T result;
try {
    result = action.get();
} catch (RuntimeException | Error e) {
    failed(trial);
    throw e;
}
succeeded(trial);
return result;
```

- **`admit`**: closed lets the call through. Open rejects it. Half-open lets exactly one call through as the trial and sets `trialRunning`. Any other caller sees the flag and is rejected.
- **`failed`**: a failed trial clears the flag and opens again from now. A failure while closed adds to the count and opens the breaker when the count reaches the threshold.
- **`succeeded`**: a successful trial clears the deadline. Any success while closed resets the count.

The action runs **outside** the lock. The three bookkeeping methods are `synchronized` because the count, the deadline and the flag change together. Holding the lock during the action would let one slow call block every caller, including calls that should fail fast.

## Details that are easy to get wrong

- **Catch `Error` too.** If the action throws an `Error` during the trial and you only catch `RuntimeException`, `trialRunning` stays `true` and the breaker rejects everything forever. The reference catches `RuntimeException | Error`, records the failure and rethrows the same object.
- **Count the cool-down from the failure.** `openUntil = clock.instant().plus(openFor)` at the moment of the failure that opens it, for the first opening and after a failed trial alike.
- **Late results.** A call admitted while closed can fail after another thread has already opened the breaker. The reference ignores that failure instead of counting it into the next closed period.
- **Use the injected clock.** `Instant.now()` makes the tests impossible to write and the behaviour impossible to check.

## What to say in the round

- Name the states and draw the three transitions before writing code.
- Say why the action runs outside the lock.
- Mention what a production breaker adds next: a failure *rate* over a sliding window instead of failures in a row, several trial calls instead of one, metrics on each transition, and treating some exceptions (like a caller's bad input) as not the dependency's fault.

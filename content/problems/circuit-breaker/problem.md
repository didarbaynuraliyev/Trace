A service calls a dependency that sometimes goes down. Build the circuit breaker that wraps those calls: after enough failures in a row it stops calling the dependency for a while, then lets one trial call through to see whether it has recovered.

You edit `CircuitBreaker.java`. `CircuitOpenException` is ready to use. The tests drive time with `ManualClock`, so read the time only from the `Clock` you are given, never from the system. **Run** runs the stage tests; **Submit** also runs hidden checks of the same rules.

### Stage 1: opening

- `new CircuitBreaker(int failureThreshold, Duration openFor, Clock clock)`. A threshold below 1, or an `openFor` that is zero or negative, is an `IllegalArgumentException`.
- `<T> T call(Supplier<T> action)` runs the action and returns its result while the breaker is **closed**.
- Anything the action throws, exception or error, counts as a failure and is rethrown unchanged.
- After `failureThreshold` failures in a row, the breaker is **open**. A success in between starts the count again.
- While open, `call` throws `CircuitOpenException` and does not run the action.
- `State state()` returns `CLOSED`, `OPEN` or `HALF_OPEN`.

### Stage 2: recovery

- The breaker stays open for `openFor`, counted from the failure that opened it. Once that time has passed, `state()` is `HALF_OPEN`. Reading the state never starts a trial by itself.
- In the half-open state the next `call` is a **trial**. If it succeeds, the breaker closes and the failure count starts from zero. If it fails, the breaker opens again for a full `openFor`, counted from that failure.
- Rejected calls don't change anything, including when the cool-down ends.

### Stage 3: many callers at once

Many threads use one breaker.

- While a trial call is running, every other call is rejected with `CircuitOpenException`. Only one trial runs at a time.
- No failure may be lost: with a threshold of 40,000, 39,999 failures from eight threads leave the breaker closed, and one more opens it.

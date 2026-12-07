Build the part of a load balancer that picks which backend server gets the next request. The work comes in four stages, the way a pair-programming round adds requirements as you go. Finish one stage, run the tests, then read the next one.

You edit `load-balancer.ts`. `backend.ts` holds `Backend` and `NoBackendAvailableError`, which are ready to use, and you may change them if you want to. The test files are read-only: each stage has its own, so you can see exactly what is checked. **Run** runs those tests. **Submit** also runs hidden checks of the same rules.

### Stage 1: round robin

- `new LoadBalancer(backends: Backend[])` takes the backends in order. An empty list, or two backends with the same `id`, is a `RangeError`. Later changes to the caller's array must not affect the balancer.
- `next(): Backend` hands out the backends in list order and starts again at the first one after the last: `a, b, c, a, b, c, …`

### Stage 2: health checks

- `markDown(id)` takes a backend out of the rotation and `markUp(id)` puts it back. An unknown id is a `RangeError`.
- `next()` skips backends that are down. If every backend is down, it throws `NoBackendAvailableError`.
- When the set of healthy backends changes, the rotation starts over from the first healthy backend. Marking a backend down when it is already down, or up when it is already up, is not a change.

With `a, b, c`: `next()` gives `a`, then `b`; `markDown("c")`; now `next()` gives `a, b, a`.

### Stage 3: weights

Each `Backend` has a `weight` (1 by default). Over any run of calls, a backend with weight 3 gets three times the calls of a backend with weight 1. The calls must also be **spread out**, not sent in bursts: with weights `a=5, b=1, c=1` the order is

`a, a, b, a, c, a, a`, and then the same seven again.

Equal weights behave exactly like stage 1, and the stage 2 rules still hold: backends that are down get nothing, and a health change starts the rotation over.

### Stage 4: health checks that take time

Node.js runs all of this code on one thread, so two calls never run at the same instant: a function that never `await`s runs to its end before anything else starts. Many requests are still in flight at once, though, and whenever code waits, other code runs in between. That is where the races are.

`refresh(check)` asks every backend whether it is healthy. `check(backend)` returns a `Promise<boolean>` that settles later, when the backend answers.

- Ask every backend at once, not one after another.
- Apply the answers together, once every backend has answered, with the stage 2 rules: only real changes start the rotation over. Until then, `next()` keeps using the health from before the refresh.
- A check that rejects, or throws instead of returning a promise, counts as down.
- Refreshes overlap when a slow one is still waiting as the next one starts. Only the refresh started last may apply its answers: an older refresh that finishes later changes nothing.
- `refresh` resolves once its answers are applied or ignored, and never rejects.

`next()`, `markDown` and `markUp` stay synchronous, and the shares must stay exact while many callers take turns: 40,000 calls from 8 async callers to four equal backends give each backend exactly 10,000.

Build the part of a load balancer that picks which backend server gets the next request. The work comes in four stages, the way a pair-programming round adds requirements as you go. Finish one stage, run the tests, then read the next one.

You edit `LoadBalancer.java`. `Backend` and `NoBackendAvailableException` are ready to use, and you may change them if you want to. The test files are read-only: each stage has its own, so you can see exactly what is checked. **Run** runs those tests. **Submit** also runs hidden checks of the same rules.

### Stage 1: round robin

- `new LoadBalancer(List<Backend> backends)` takes the backends in order. An empty list, or two backends with the same `id`, is an `IllegalArgumentException`. Later changes to the caller's list must not affect the balancer.
- `Backend next()` hands out the backends in list order and starts again at the first one after the last: `a, b, c, a, b, c, …`

### Stage 2: health checks

- `markDown(String id)` takes a backend out of the rotation and `markUp(String id)` puts it back. An unknown id is an `IllegalArgumentException`.
- `next()` skips backends that are down. If every backend is down, it throws `NoBackendAvailableException`.
- When the set of healthy backends changes, the rotation starts over from the first healthy backend. Marking a backend down when it is already down, or up when it is already up, is not a change.

With `a, b, c`: `next()` gives `a`, then `b`; `markDown("c")`; now `next()` gives `a, b, a`.

### Stage 3: weights

Each `Backend` has a `weight` (1 by default). Over any run of calls, a backend with weight 3 gets three times the calls of a backend with weight 1. The calls must also be **spread out**, not sent in bursts: with weights `a=5, b=1, c=1` the order is

`a, a, b, a, c, a, a`, and then the same seven again.

Equal weights behave exactly like stage 1, and the stage 2 rules still hold: backends that are down get nothing, and a health change starts the rotation over.

### Stage 4: many callers at once

Requests arrive on many threads. `next()`, `markDown` and `markUp` may be called at the same time from any thread. The shares must stay exact: 40,000 calls spread over 8 threads to four equal backends give each backend exactly 10,000.

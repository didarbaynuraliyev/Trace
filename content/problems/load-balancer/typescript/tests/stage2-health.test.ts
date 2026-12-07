import { beforeEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import { Backend, NoBackendAvailableError } from "./backend";
import { LoadBalancer } from "./load-balancer";
import { take } from "./picks";

describe("Stage 2: health checks", () => {
    let balancer: LoadBalancer;

    beforeEach(() => {
        balancer = new LoadBalancer([new Backend("a"), new Backend("b"), new Backend("c")]);
    });

    it("skips a backend that is down", () => {
        balancer.markDown("b");

        assert.deepEqual(take(balancer, 4), ["a", "c", "a", "c"]);
    });

    it("starts the rotation over when health changes", () => {
        assert.deepEqual(take(balancer, 2), ["a", "b"]);

        balancer.markDown("c");

        assert.deepEqual(take(balancer, 3), ["a", "b", "a"]);
    });

    it("puts a backend back with markUp", () => {
        balancer.markDown("b");
        assert.deepEqual(take(balancer, 2), ["a", "c"]);

        balancer.markUp("b");

        assert.deepEqual(take(balancer, 3), ["a", "b", "c"]);
    });

    it("treats a repeated mark as no change", () => {
        balancer.markDown("b");
        assert.deepEqual(take(balancer, 1), ["a"]);

        balancer.markDown("b");
        balancer.markUp("a");

        assert.deepEqual(take(balancer, 2), ["c", "a"]);
    });

    it("fails when every backend is down", () => {
        balancer.markDown("a");
        balancer.markDown("b");
        balancer.markDown("c");

        assert.throws(() => balancer.next(), NoBackendAvailableError);
    });

    it("rejects an id it does not know", () => {
        assert.throws(() => balancer.markDown("z"), RangeError);
        assert.throws(() => balancer.markUp("z"), RangeError);
    });
});

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { Backend } from "./backend";
import { LoadBalancer } from "./load-balancer";
import { take } from "./picks";

const a = new Backend("a");
const b = new Backend("b");
const c = new Backend("c");

describe("Stage 1: round robin", () => {
    it("hands out backends in list order and wraps around", () => {
        const balancer = new LoadBalancer([a, b, c]);

        assert.deepEqual(take(balancer, 7), ["a", "b", "c", "a", "b", "c", "a"]);
    });

    it("keeps handing out a single backend", () => {
        const balancer = new LoadBalancer([a]);

        assert.deepEqual(take(balancer, 3), ["a", "a", "a"]);
    });

    it("rejects an empty list", () => {
        assert.throws(() => new LoadBalancer([]), RangeError);
    });

    it("rejects two backends with the same id", () => {
        assert.throws(() => new LoadBalancer([a, new Backend("a")]), RangeError);
    });

    it("ignores later changes to the list it was given", () => {
        const backends = [a, b];
        const balancer = new LoadBalancer(backends);
        backends.push(c);

        assert.deepEqual(take(balancer, 4), ["a", "b", "a", "b"]);
    });
});

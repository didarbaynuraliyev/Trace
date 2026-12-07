import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { Backend } from "./backend";
import { LoadBalancer } from "./load-balancer";
import { count, take } from "./picks";

describe("Stage 3: weights", () => {
    it("spreads a heavy backend out instead of sending it a burst", () => {
        const balancer = new LoadBalancer([new Backend("a", 5), new Backend("b", 1), new Backend("c", 1)]);

        assert.deepEqual(take(balancer, 14), ["a", "a", "b", "a", "c", "a", "a", "a", "a", "b", "a", "c", "a", "a"]);
    });

    it("gives each backend its share of the calls", () => {
        const balancer = new LoadBalancer([new Backend("a", 3), new Backend("b", 2), new Backend("c", 1)]);

        assert.deepEqual(count(balancer, 600), { a: 300, b: 200, c: 100 });
    });

    it("shares the calls among the backends that are up", () => {
        const balancer = new LoadBalancer([new Backend("a", 3), new Backend("b", 2), new Backend("c", 1)]);

        balancer.markDown("a");

        assert.deepEqual(count(balancer, 300), { b: 200, c: 100 });
    });

    it("treats equal weights as plain round robin", () => {
        const balancer = new LoadBalancer([new Backend("a", 2), new Backend("b", 2), new Backend("c", 2)]);

        assert.deepEqual(take(balancer, 6), ["a", "b", "c", "a", "b", "c"]);
    });
});

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { Backend, NoBackendAvailableError } from "./backend";
import { LoadBalancer } from "./load-balancer";
import { take } from "./picks";
import { Probe } from "./probe";

describe("Submit checks", () => {
    it("never hands out a heavy backend that is down", () => {
        const balancer = new LoadBalancer([new Backend("a", 10), new Backend("b", 1)]);
        take(balancer, 5);

        balancer.markDown("a");

        assert.deepEqual(take(balancer, 3), ["b", "b", "b"]);
    });

    it("comes back after the only backend was down", () => {
        const balancer = new LoadBalancer([new Backend("a")]);
        balancer.markDown("a");
        assert.throws(() => balancer.next(), NoBackendAvailableError);

        balancer.markUp("a");

        assert.deepEqual(take(balancer, 2), ["a", "a"]);
    });

    it("handles weights far beyond 32 bits", () => {
        const balancer = new LoadBalancer([new Backend("a", 1_500_000_000_000), new Backend("b", 1_500_000_000_000)]);

        assert.deepEqual(take(balancer, 4), ["a", "b", "a", "b"]);
    });

    it("returns the very Backend objects it was given", () => {
        const a = new Backend("a", 2);
        const balancer = new LoadBalancer([a, new Backend("b")]);

        assert.equal(balancer.next(), a);
    });

    it("restarts the weighted rotation when a backend comes back", () => {
        const balancer = new LoadBalancer([new Backend("a", 5), new Backend("b", 1), new Backend("c", 1)]);
        balancer.markDown("b");
        take(balancer, 3);

        balancer.markUp("b");

        assert.deepEqual(take(balancer, 7), ["a", "a", "b", "a", "c", "a", "a"]);
    });

    it("keeps the rotation going when a refresh changes nothing", async () => {
        const balancer = new LoadBalancer([new Backend("a"), new Backend("b"), new Backend("c")]);
        assert.deepEqual(take(balancer, 1), ["a"]);
        const probe = new Probe();
        const refreshed = balancer.refresh(probe.check);

        await probe.answerAll({ a: true, b: true, c: true });
        await refreshed;

        assert.deepEqual(take(balancer, 2), ["b", "c"]);
    });

    it("counts a check that throws before it returns a promise as down", async () => {
        const balancer = new LoadBalancer([new Backend("a"), new Backend("b")]);

        await balancer.refresh((backend) => {
            if (backend.id === "a") {
                throw new Error("The probe could not be sent");
            }
            return Promise.resolve(true);
        });

        assert.deepEqual(take(balancer, 2), ["b", "b"]);
    });

    it("resolves even when every check fails", async () => {
        const balancer = new LoadBalancer([new Backend("a"), new Backend("b")]);

        await balancer.refresh(() => Promise.reject(new Error("The network is down")));

        assert.throws(() => balancer.next(), NoBackendAvailableError);
    });
});

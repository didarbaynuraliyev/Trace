import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { Backend } from "./backend";
import { LoadBalancer } from "./load-balancer";
import { take, tally } from "./picks";
import { Probe, settle } from "./probe";

const CALLERS = 8;

function threeBackends(): LoadBalancer {
    return new LoadBalancer([new Backend("a"), new Backend("b"), new Backend("c")]);
}

async function callFromManyCallers(balancer: LoadBalancer, callsEach: number): Promise<Record<string, number>> {
    const callers = Array.from({ length: CALLERS }, async () => {
        const ids: string[] = [];
        for (let i = 0; i < callsEach; i++) {
            await Promise.resolve();
            ids.push(balancer.next().id);
        }
        return ids;
    });
    return tally((await Promise.all(callers)).flat());
}

describe("Stage 4: health checks that take time", () => {
    it("asks every backend at once", async () => {
        const balancer = threeBackends();
        const probe = new Probe();

        balancer.refresh(probe.check).catch(() => undefined);
        await settle();

        assert.deepEqual(probe.asked(), ["a", "b", "c"]);
    });

    it("changes nothing until every check has answered", async () => {
        const balancer = threeBackends();
        const probe = new Probe();
        const refreshed = balancer.refresh(probe.check);
        await probe.answer("a", false);
        await probe.answer("b", true);

        assert.deepEqual(take(balancer, 3), ["a", "b", "c"]);

        await probe.answer("c", true);
        await refreshed;

        assert.deepEqual(take(balancer, 3), ["b", "c", "b"]);
    });

    it("counts a check that fails as down", async () => {
        const balancer = threeBackends();
        const probe = new Probe();
        const refreshed = balancer.refresh(probe.check);
        await probe.answer("a", true);
        await probe.fail("b");
        await probe.answer("c", true);

        await refreshed;

        assert.deepEqual(take(balancer, 3), ["a", "c", "a"]);
    });

    it("ignores an older refresh that finishes last", async () => {
        const balancer = threeBackends();
        const older = new Probe();
        const newer = new Probe();
        const first = balancer.refresh(older.check);
        const second = balancer.refresh(newer.check);
        await newer.answerAll({ a: true, b: false, c: true });
        await second;
        await older.answerAll({ a: false, b: true, c: true });
        await first;

        assert.deepEqual(take(balancer, 3), ["a", "c", "a"]);
    });

    it("keeps shares exact while many callers take turns", async () => {
        const balancer = new LoadBalancer([new Backend("a"), new Backend("b"), new Backend("c"), new Backend("d")]);

        const counts = await callFromManyCallers(balancer, 5_000);

        assert.deepEqual(counts, { a: 10_000, b: 10_000, c: 10_000, d: 10_000 });
    });

    it("keeps handing out backends while refreshes come and go", async () => {
        const balancer = threeBackends();
        const flapping = (async () => {
            for (let i = 0; i < 2_000; i++) {
                await balancer.refresh(async (backend) => backend.id !== "b" || i % 2 === 1);
            }
        })();

        const counts = await callFromManyCallers(balancer, 5_000);
        await flapping;

        assert.equal(Object.values(counts).reduce((sum, n) => sum + n, 0), 40_000);
        assert.deepEqual(take(balancer, 3).sort(), ["a", "b", "c"]);
    });
});

import { LoadBalancer } from "./load-balancer";

export function take(balancer: LoadBalancer, count: number): string[] {
    const ids: string[] = [];
    for (let i = 0; i < count; i++) {
        ids.push(balancer.next().id);
    }
    return ids;
}

export function count(balancer: LoadBalancer, calls: number): Record<string, number> {
    return tally(take(balancer, calls));
}

export function tally(ids: string[]): Record<string, number> {
    const counts: Record<string, number> = {};
    for (const id of ids) {
        counts[id] = (counts[id] ?? 0) + 1;
    }
    return counts;
}

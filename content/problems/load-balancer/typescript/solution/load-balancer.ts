import { Backend, NoBackendAvailableError } from "./backend";

export type HealthCheck = (backend: Backend) => Promise<boolean>;

export class LoadBalancer {
    private readonly backends: readonly Backend[];
    private readonly positions = new Map<string, number>();
    private readonly current: number[];
    private readonly down: boolean[];
    private refreshes = 0;

    constructor(backends: Backend[]) {
        if (backends.length === 0) {
            throw new RangeError("A load balancer needs at least one backend");
        }
        this.backends = [...backends];
        this.backends.forEach((backend, i) => {
            if (this.positions.has(backend.id)) {
                throw new RangeError(`Two backends share the id ${backend.id}`);
            }
            this.positions.set(backend.id, i);
        });
        this.current = new Array<number>(this.backends.length).fill(0);
        this.down = new Array<boolean>(this.backends.length).fill(false);
    }

    next(): Backend {
        let total = 0;
        let best = -1;
        for (let i = 0; i < this.backends.length; i++) {
            if (this.down[i]) {
                continue;
            }
            const weight = this.backends[i].weight;
            this.current[i] += weight;
            total += weight;
            if (best < 0 || this.current[i] > this.current[best]) {
                best = i;
            }
        }
        if (best < 0) {
            throw new NoBackendAvailableError("Every backend is marked down");
        }
        this.current[best] -= total;
        return this.backends[best];
    }

    markDown(id: string): void {
        this.apply(new Map([[this.position(id), false]]));
    }

    markUp(id: string): void {
        this.apply(new Map([[this.position(id), true]]));
    }

    async refresh(check: HealthCheck): Promise<void> {
        const ticket = ++this.refreshes;
        const answers = await Promise.all(this.backends.map((backend) => this.ask(check, backend)));
        if (ticket !== this.refreshes) {
            return;
        }
        this.apply(new Map(answers.map((healthy, i) => [i, healthy])));
    }

    private async ask(check: HealthCheck, backend: Backend): Promise<boolean> {
        try {
            return (await check(backend)) === true;
        } catch {
            return false;
        }
    }

    private apply(health: Map<number, boolean>): void {
        let changed = false;
        for (const [position, healthy] of health) {
            if (this.down[position] !== healthy) {
                continue;
            }
            this.down[position] = !healthy;
            changed = true;
        }
        if (changed) {
            this.current.fill(0);
        }
    }

    private position(id: string): number {
        const position = this.positions.get(id);
        if (position === undefined) {
            throw new RangeError(`No backend with id ${id}`);
        }
        return position;
    }
}

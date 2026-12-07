import { Backend, NoBackendAvailableError } from "./backend";

export type HealthCheck = (backend: Backend) => Promise<boolean>;

export class LoadBalancer {
    constructor(backends: Backend[]) {
        throw new Error("Stage 1: keep the backends and start the rotation");
    }

    next(): Backend {
        throw new Error("Stage 1: hand out the next backend");
    }

    markDown(id: string): void {
        throw new Error("Stage 2: take a backend out of the rotation");
    }

    markUp(id: string): void {
        throw new Error("Stage 2: put a backend back into the rotation");
    }

    async refresh(check: HealthCheck): Promise<void> {
        throw new Error("Stage 4: ask every backend at once and apply the answers together");
    }
}

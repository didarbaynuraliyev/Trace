import { Backend } from "./backend";

type Answer = { resolve: (healthy: boolean) => void; reject: (error: Error) => void };

export class Probe {
    private readonly waiting = new Map<string, Answer[]>();

    readonly check = (backend: Backend): Promise<boolean> =>
        new Promise((resolve, reject) => {
            const answers = this.waiting.get(backend.id) ?? [];
            answers.push({ resolve, reject });
            this.waiting.set(backend.id, answers);
        });

    asked(): string[] {
        return [...this.waiting.entries()].filter(([, answers]) => answers.length > 0).map(([id]) => id).sort();
    }

    async answer(id: string, healthy: boolean): Promise<void> {
        this.next(id).resolve(healthy);
        await settle();
    }

    async fail(id: string): Promise<void> {
        this.next(id).reject(new Error(`The check of ${id} timed out`));
        await settle();
    }

    async answerAll(health: Record<string, boolean>): Promise<void> {
        for (const [id, healthy] of Object.entries(health)) {
            await this.answer(id, healthy);
        }
    }

    private next(id: string): Answer {
        const answer = this.waiting.get(id)?.shift();
        if (answer === undefined) {
            throw new Error(`Nobody is waiting for the health of ${id}`);
        }
        return answer;
    }
}

export function settle(): Promise<void> {
    return new Promise((resolve) => setImmediate(resolve));
}

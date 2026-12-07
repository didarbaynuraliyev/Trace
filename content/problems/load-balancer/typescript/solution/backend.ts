export class Backend {
    readonly id: string;
    readonly weight: number;

    constructor(id: string, weight = 1) {
        if (id.trim() === "") {
            throw new RangeError("A backend needs an id");
        }
        if (!Number.isInteger(weight) || weight < 1) {
            throw new RangeError(`Weight must be a whole number of at least 1, got ${weight}`);
        }
        this.id = id;
        this.weight = weight;
    }
}

export class NoBackendAvailableError extends Error {
    constructor(message: string) {
        super(message);
        this.name = "NoBackendAvailableError";
    }
}

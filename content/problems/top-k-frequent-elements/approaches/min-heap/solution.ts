class Solution {
    topKFrequent(nums: number[], k: number): number[] {
        const count = new Map<number, number>();
        for (const num of nums) {
            count.set(num, (count.get(num) ?? 0) + 1);
        }
        const heap = new MinHeap((num) => count.get(num)!);
        for (const num of count.keys()) {
            heap.push(num);
            if (heap.size() > k) {
                heap.pop();
            }
        }
        const result = new Array<number>(k);
        for (let i = k - 1; i >= 0; i--) {
            result[i] = heap.pop();
        }
        return result;
    }
}

class MinHeap {
    private readonly items: number[] = [];

    constructor(private readonly priority: (item: number) => number) {}

    size(): number {
        return this.items.length;
    }

    push(item: number): void {
        this.items.push(item);
        let at = this.items.length - 1;
        while (at > 0) {
            const parent = (at - 1) >> 1;
            if (this.priority(this.items[parent]) <= this.priority(this.items[at])) {
                break;
            }
            this.swap(at, parent);
            at = parent;
        }
    }

    pop(): number {
        const top = this.items[0];
        const last = this.items.pop()!;
        if (this.items.length > 0) {
            this.items[0] = last;
            this.sink(0);
        }
        return top;
    }

    private sink(at: number): void {
        for (;;) {
            const left = 2 * at + 1;
            const right = left + 1;
            let smallest = at;
            if (left < this.items.length && this.priority(this.items[left]) < this.priority(this.items[smallest])) {
                smallest = left;
            }
            if (right < this.items.length && this.priority(this.items[right]) < this.priority(this.items[smallest])) {
                smallest = right;
            }
            if (smallest === at) {
                return;
            }
            this.swap(at, smallest);
            at = smallest;
        }
    }

    private swap(i: number, j: number): void {
        [this.items[i], this.items[j]] = [this.items[j], this.items[i]];
    }
}

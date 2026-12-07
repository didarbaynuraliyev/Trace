class Solution {
    topKFrequent(nums: number[], k: number): number[] {
        const count = new Map<number, number>();
        for (const num of nums) {
            count.set(num, (count.get(num) ?? 0) + 1);
        }
        const distinct = [...count.keys()].sort((a, b) => count.get(b)! - count.get(a)!);
        return distinct.slice(0, k);
    }
}

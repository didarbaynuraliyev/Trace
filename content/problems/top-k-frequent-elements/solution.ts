class Solution {
    topKFrequent(nums: number[], k: number): number[] {
        const count = new Map<number, number>();
        for (const num of nums) {
            count.set(num, (count.get(num) ?? 0) + 1);
        }
        const buckets: number[][] = Array.from({ length: nums.length + 1 }, () => []);
        for (const [num, times] of count) {
            buckets[times].push(num);
        }
        const result: number[] = [];
        for (let times = nums.length; times > 0 && result.length < k; times--) {
            for (const num of buckets[times]) {
                if (result.length < k) {
                    result.push(num);
                }
            }
        }
        return result;
    }
}

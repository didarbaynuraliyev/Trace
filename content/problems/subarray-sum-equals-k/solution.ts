class Solution {
    subarraySum(nums: number[], k: number): number {
        const prefixCount = new Map<number, number>([[0, 1]]);
        let prefix = 0;
        let count = 0;
        for (const num of nums) {
            prefix += num;
            count += prefixCount.get(prefix - k) ?? 0;
            prefixCount.set(prefix, (prefixCount.get(prefix) ?? 0) + 1);
        }
        return count;
    }
}

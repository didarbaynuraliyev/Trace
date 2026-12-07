class Solution {
    twoSum(nums: number[], target: number): number[] {
        const seen = new Map<number, number>();
        for (let i = 0; i < nums.length; i++) {
            const at = seen.get(target - nums[i]);
            if (at !== undefined) {
                return [at, i];
            }
            seen.set(nums[i], i);
        }
        return [];
    }
}

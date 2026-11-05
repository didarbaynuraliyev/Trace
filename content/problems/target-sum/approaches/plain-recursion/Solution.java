class Solution {
    public int findTargetSumWays(int[] nums, int target) {
        return count(nums, 0, 0, target);
    }

    private int count(int[] nums, int i, int sum, int target) {
        if (i == nums.length) {
            return sum == target ? 1 : 0;
        }
        int plus = count(nums, i + 1, sum + nums[i], target);
        int minus = count(nums, i + 1, sum - nums[i], target);
        return plus + minus;
    }
}

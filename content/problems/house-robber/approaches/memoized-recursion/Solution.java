class Solution {
    public int rob(int[] nums) {
        int[] memo = new int[nums.length];
        Arrays.fill(memo, -1);
        return best(nums, 0, memo);
    }

    private int best(int[] nums, int i, int[] memo) {
        if (i >= nums.length) {
            return 0;
        }
        if (memo[i] != -1) {
            return memo[i];
        }
        memo[i] = Math.max(best(nums, i + 1, memo), nums[i] + best(nums, i + 2, memo));
        return memo[i];
    }
}

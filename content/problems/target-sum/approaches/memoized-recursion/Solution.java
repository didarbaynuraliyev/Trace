class Solution {
    public int findTargetSumWays(int[] nums, int target) {
        int total = 0;
        for (int num : nums) {
            total += num;
        }
        int[][] memo = new int[nums.length][2 * total + 1];
        for (int[] row : memo) {
            Arrays.fill(row, -1);
        }
        return count(nums, 0, 0, target, total, memo);
    }

    private int count(int[] nums, int i, int sum, int target, int total, int[][] memo) {
        if (i == nums.length) {
            return sum == target ? 1 : 0;
        }
        if (memo[i][sum + total] != -1) {
            return memo[i][sum + total];
        }
        int plus = count(nums, i + 1, sum + nums[i], target, total, memo);
        int minus = count(nums, i + 1, sum - nums[i], target, total, memo);
        memo[i][sum + total] = plus + minus;
        return memo[i][sum + total];
    }
}

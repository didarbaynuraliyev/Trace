class Solution {
    public int rob(int[] nums) {
        int[][] memo = new int[2][nums.length];
        for (int[] row : memo) {
            Arrays.fill(row, -1);
        }
        return best(nums, 0, false, memo);
    }

    private int best(int[] nums, int i, boolean tookFirst, int[][] memo) {
        if (i >= nums.length) {
            return 0;
        }
        if (i == nums.length - 1 && tookFirst) {
            return 0;
        }
        int row = tookFirst ? 1 : 0;
        if (memo[row][i] != -1) {
            return memo[row][i];
        }
        int skip = best(nums, i + 1, tookFirst, memo);
        int rob = nums[i] + best(nums, i + 2, tookFirst || i == 0, memo);
        memo[row][i] = Math.max(skip, rob);
        return memo[row][i];
    }
}

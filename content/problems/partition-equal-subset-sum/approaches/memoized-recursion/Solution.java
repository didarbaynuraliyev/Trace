class Solution {
    public boolean canPartition(int[] nums) {
        int total = 0;
        for (int x : nums) {
            total += x;
        }
        if (total % 2 != 0) {
            return false;
        }
        int target = total / 2;
        return canReach(nums, 0, target, new Boolean[nums.length][target + 1]);
    }

    private boolean canReach(int[] nums, int i, int left, Boolean[][] memo) {
        if (left == 0) {
            return true;
        }
        if (i == nums.length || left < 0) {
            return false;
        }
        if (memo[i][left] != null) {
            return memo[i][left];
        }
        boolean found = canReach(nums, i + 1, left - nums[i], memo) || canReach(nums, i + 1, left, memo);
        memo[i][left] = found;
        return found;
    }
}

class Solution {
    public boolean canPartition(int[] nums) {
        int total = 0;
        for (int x : nums) {
            total += x;
        }
        if (total % 2 != 0) {
            return false;
        }
        return canReach(nums, 0, total / 2);
    }

    private boolean canReach(int[] nums, int i, int left) {
        if (left == 0) {
            return true;
        }
        if (i == nums.length || left < 0) {
            return false;
        }
        return canReach(nums, i + 1, left - nums[i]) || canReach(nums, i + 1, left);
    }
}

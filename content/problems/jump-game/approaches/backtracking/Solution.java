class Solution {
    public boolean canJump(int[] nums) {
        return canReach(nums, 0);
    }

    private boolean canReach(int[] nums, int i) {
        if (i >= nums.length - 1) {
            return true;
        }
        for (int step = nums[i]; step >= 1; step--) {
            if (canReach(nums, i + step)) {
                return true;
            }
        }
        return false;
    }
}

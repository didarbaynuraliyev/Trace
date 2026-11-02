class Solution {
    public int maxSubArray(int[] nums) {
        return maxIn(nums, 0, nums.length - 1);
    }

    private int maxIn(int[] nums, int lo, int hi) {
        if (lo == hi) {
            return nums[lo];
        }
        int mid = (lo + hi) / 2;
        int leftBest = maxIn(nums, lo, mid);
        int rightBest = maxIn(nums, mid + 1, hi);
        int sum = 0;
        int leftReach = Integer.MIN_VALUE;
        for (int i = mid; i >= lo; i--) {
            sum += nums[i];
            leftReach = Math.max(leftReach, sum);
        }
        sum = 0;
        int rightReach = Integer.MIN_VALUE;
        for (int i = mid + 1; i <= hi; i++) {
            sum += nums[i];
            rightReach = Math.max(rightReach, sum);
        }
        return Math.max(Math.max(leftBest, rightBest), leftReach + rightReach);
    }
}

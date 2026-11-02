class Solution {
    public int search(int[] nums, int target) {
        return searchRange(nums, target, 0, nums.length - 1);
    }

    private int searchRange(int[] nums, int target, int lo, int hi) {
        if (lo > hi) {
            return -1;
        }
        int mid = lo + (hi - lo) / 2;
        if (nums[mid] == target) {
            return mid;
        }
        if (nums[mid] < target) {
            return searchRange(nums, target, mid + 1, hi);
        }
        return searchRange(nums, target, lo, mid - 1);
    }
}

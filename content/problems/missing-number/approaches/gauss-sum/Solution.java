class Solution {
    public int missingNumber(int[] nums) {
        int n = nums.length;
        long total = (long) n * (n + 1) / 2;
        for (int value : nums) {
            total -= value;
        }
        return (int) total;
    }
}

class Solution {
    public int findTargetSumWays(int[] nums, int target) {
        int total = 0;
        for (int num : nums) {
            total += num;
        }
        if (Math.abs(target) > total) {
            return 0;
        }
        int n = nums.length;
        int[][] ways = new int[n + 1][2 * total + 1];
        ways[0][total] = 1;
        for (int i = 1; i <= n; i++) {
            int num = nums[i - 1];
            for (int sum = -total; sum <= total; sum++) {
                int count = ways[i - 1][sum + total];
                if (count == 0) {
                    continue;
                }
                ways[i][sum + num + total] += count;
                ways[i][sum - num + total] += count;
            }
        }
        return ways[n][target + total];
    }
}

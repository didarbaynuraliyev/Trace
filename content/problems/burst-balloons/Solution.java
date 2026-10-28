class Solution {
    public int maxCoins(int[] nums) {
        int n = nums.length;
        int[] vals = new int[n + 2];
        vals[0] = 1;
        vals[n + 1] = 1;
        for (int i = 0; i < n; i++) {
            vals[i + 1] = nums[i];
        }
        int[][] best = new int[n + 2][n + 2];
        for (int len = 1; len <= n; len++) {
            for (int left = 1; left + len - 1 <= n; left++) {
                int right = left + len - 1;
                for (int last = left; last <= right; last++) {
                    int coins = vals[left - 1] * vals[last] * vals[right + 1]
                            + best[left][last - 1] + best[last + 1][right];
                    best[left][right] = Math.max(best[left][right], coins);
                }
            }
        }
        return best[1][n];
    }
}

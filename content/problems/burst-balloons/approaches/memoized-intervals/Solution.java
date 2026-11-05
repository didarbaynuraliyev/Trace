class Solution {
    public int maxCoins(int[] nums) {
        int n = nums.length;
        int[] vals = new int[n + 2];
        vals[0] = 1;
        vals[n + 1] = 1;
        for (int i = 0; i < n; i++) {
            vals[i + 1] = nums[i];
        }
        int[][] memo = new int[n + 2][n + 2];
        for (int[] row : memo) {
            Arrays.fill(row, -1);
        }
        return solve(vals, memo, 1, n);
    }

    private int solve(int[] vals, int[][] memo, int left, int right) {
        if (left > right) {
            return 0;
        }
        if (memo[left][right] != -1) {
            return memo[left][right];
        }
        int best = 0;
        for (int last = left; last <= right; last++) {
            int coins = vals[left - 1] * vals[last] * vals[right + 1]
                    + solve(vals, memo, left, last - 1) + solve(vals, memo, last + 1, right);
            best = Math.max(best, coins);
        }
        memo[left][right] = best;
        return best;
    }
}

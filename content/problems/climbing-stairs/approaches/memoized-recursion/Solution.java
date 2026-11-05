class Solution {
    public int climbStairs(int n) {
        int[] memo = new int[n + 1];
        return ways(n, memo);
    }

    private int ways(int i, int[] memo) {
        if (i <= 1) {
            return 1;
        }
        if (memo[i] != 0) {
            return memo[i];
        }
        memo[i] = ways(i - 1, memo) + ways(i - 2, memo);
        return memo[i];
    }
}

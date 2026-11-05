class Solution {
    public int change(int amount, int[] coins) {
        int[][] memo = new int[coins.length][amount + 1];
        for (int[] row : memo) {
            Arrays.fill(row, -1);
        }
        return count(coins, 0, amount, memo);
    }

    private int count(int[] coins, int i, int left, int[][] memo) {
        if (left == 0) {
            return 1;
        }
        if (i == coins.length) {
            return 0;
        }
        if (memo[i][left] != -1) {
            return memo[i][left];
        }
        int ways = count(coins, i + 1, left, memo);
        if (coins[i] <= left) {
            ways += count(coins, i, left - coins[i], memo);
        }
        memo[i][left] = ways;
        return ways;
    }
}

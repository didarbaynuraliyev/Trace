class Solution {
    public int change(int amount, int[] coins) {
        int n = coins.length;
        int[][] ways = new int[n + 1][amount + 1];
        ways[0][0] = 1;
        for (int i = 1; i <= n; i++) {
            int coin = coins[i - 1];
            for (int a = 0; a <= amount; a++) {
                ways[i][a] = ways[i - 1][a];
                if (a >= coin) {
                    ways[i][a] += ways[i][a - coin];
                }
            }
        }
        return ways[n][amount];
    }
}

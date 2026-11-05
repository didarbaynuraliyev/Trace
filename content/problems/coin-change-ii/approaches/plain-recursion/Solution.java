class Solution {
    public int change(int amount, int[] coins) {
        return count(coins, 0, amount);
    }

    private int count(int[] coins, int i, int left) {
        if (left == 0) {
            return 1;
        }
        if (i == coins.length) {
            return 0;
        }
        int ways = count(coins, i + 1, left);
        if (coins[i] <= left) {
            ways += count(coins, i, left - coins[i]);
        }
        return ways;
    }
}

class Solution {
    public int coinChange(int[] coins, int amount) {
        int[] memo = new int[amount + 1];
        return fewest(coins, amount, memo);
    }

    private int fewest(int[] coins, int left, int[] memo) {
        if (left == 0) {
            return 0;
        }
        if (memo[left] != 0) {
            return memo[left];
        }
        int best = -1;
        for (int coin : coins) {
            if (coin <= left) {
                int rest = fewest(coins, left - coin, memo);
                if (rest != -1 && (best == -1 || rest + 1 < best)) {
                    best = rest + 1;
                }
            }
        }
        memo[left] = best;
        return best;
    }
}

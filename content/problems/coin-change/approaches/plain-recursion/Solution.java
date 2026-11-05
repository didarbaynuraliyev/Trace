class Solution {
    public int coinChange(int[] coins, int amount) {
        return fewest(coins, amount);
    }

    private int fewest(int[] coins, int left) {
        if (left == 0) {
            return 0;
        }
        int best = -1;
        for (int coin : coins) {
            if (coin <= left) {
                int rest = fewest(coins, left - coin);
                if (rest != -1 && (best == -1 || rest + 1 < best)) {
                    best = rest + 1;
                }
            }
        }
        return best;
    }
}

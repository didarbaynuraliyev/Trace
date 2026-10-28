class Solution {
    public int maxProfit(int[] prices) {
        int minPrice = prices[0];
        int best = 0;
        for (int day = 1; day < prices.length; day++) {
            if (prices[day] < minPrice) {
                minPrice = prices[day];
            } else {
                best = Math.max(best, prices[day] - minPrice);
            }
        }
        return best;
    }
}

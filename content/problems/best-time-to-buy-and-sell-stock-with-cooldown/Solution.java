class Solution {
    public int maxProfit(int[] prices) {
        int hold = -prices[0];
        int sold = Integer.MIN_VALUE;
        int rest = 0;
        for (int day = 1; day < prices.length; day++) {
            int newHold = Math.max(hold, rest - prices[day]);
            int newSold = hold + prices[day];
            int newRest = Math.max(rest, sold);
            hold = newHold;
            sold = newSold;
            rest = newRest;
        }
        return Math.max(sold, rest);
    }
}

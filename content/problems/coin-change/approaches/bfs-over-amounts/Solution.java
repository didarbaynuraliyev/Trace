class Solution {
    public int coinChange(int[] coins, int amount) {
        boolean[] seen = new boolean[amount + 1];
        Deque<Integer> queue = new ArrayDeque<>();
        seen[0] = true;
        queue.add(0);
        int used = 0;
        while (!queue.isEmpty()) {
            for (int size = queue.size(); size > 0; size--) {
                int paid = queue.poll();
                if (paid == amount) {
                    return used;
                }
                for (int coin : coins) {
                    if (coin <= amount - paid && !seen[paid + coin]) {
                        seen[paid + coin] = true;
                        queue.add(paid + coin);
                    }
                }
            }
            used++;
        }
        return -1;
    }
}

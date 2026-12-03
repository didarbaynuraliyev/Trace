class Solution {
    private boolean[] locked;
    private boolean[] haveCrate;
    private boolean[] haveKey;
    private boolean[] queued;
    private final Deque<Integer> ready = new ArrayDeque<>();

    public int collect(boolean[] locked, int[] coins, int[][] keys, int[][] inside, int[] start) {
        int n = coins.length;
        this.locked = locked;
        haveCrate = new boolean[n];
        haveKey = new boolean[n];
        queued = new boolean[n];
        for (int crate : start) {
            haveCrate[crate] = true;
            offer(crate);
        }
        int total = 0;
        while (!ready.isEmpty()) {
            int crate = ready.poll();
            total += coins[crate];
            for (int key : keys[crate]) {
                haveKey[key] = true;
                offer(key);
            }
            for (int inner : inside[crate]) {
                haveCrate[inner] = true;
                offer(inner);
            }
        }
        return total;
    }

    private void offer(int crate) {
        if (haveCrate[crate] && !queued[crate] && (!locked[crate] || haveKey[crate])) {
            queued[crate] = true;
            ready.add(crate);
        }
    }
}

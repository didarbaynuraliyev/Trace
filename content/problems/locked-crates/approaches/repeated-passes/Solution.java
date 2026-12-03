class Solution {
    public int collect(boolean[] locked, int[] coins, int[][] keys, int[][] inside, int[] start) {
        int n = coins.length;
        boolean[] haveKey = new boolean[n];
        boolean[] opened = new boolean[n];
        List<Integer> held = new ArrayList<>();
        for (int crate : start) {
            held.add(crate);
        }
        int total = 0;
        boolean progress = true;
        while (progress) {
            progress = false;
            for (int i = 0; i < held.size(); i++) {
                int crate = held.get(i);
                if (opened[crate] || (locked[crate] && !haveKey[crate])) {
                    continue;
                }
                opened[crate] = true;
                total += coins[crate];
                for (int key : keys[crate]) {
                    haveKey[key] = true;
                }
                for (int inner : inside[crate]) {
                    held.add(inner);
                }
                progress = true;
            }
        }
        return total;
    }
}

class Solution {
    public int maxCoins(int[] nums) {
        List<Integer> row = new ArrayList<>();
        for (int x : nums) {
            row.add(x);
        }
        return burstAll(row);
    }

    private int burstAll(List<Integer> row) {
        int best = 0;
        for (int i = 0; i < row.size(); i++) {
            int left = i > 0 ? row.get(i - 1) : 1;
            int right = i + 1 < row.size() ? row.get(i + 1) : 1;
            int x = row.remove(i);
            best = Math.max(best, left * x * right + burstAll(row));
            row.add(i, x);
        }
        return best;
    }
}

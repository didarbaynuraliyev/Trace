class KthLargest {
    private final int k;
    private final List<Integer> sorted = new ArrayList<>();

    public KthLargest(int k, int[] nums) {
        this.k = k;
        for (int num : nums) {
            sorted.add(num);
        }
        Collections.sort(sorted);
    }

    public int add(int val) {
        int lo = 0;
        int hi = sorted.size();
        while (lo < hi) {
            int mid = (lo + hi) / 2;
            if (sorted.get(mid) < val) {
                lo = mid + 1;
            } else {
                hi = mid;
            }
        }
        sorted.add(lo, val);
        return sorted.get(sorted.size() - k);
    }
}

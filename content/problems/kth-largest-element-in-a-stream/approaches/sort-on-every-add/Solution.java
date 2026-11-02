class KthLargest {
    private final int k;
    private final List<Integer> values = new ArrayList<>();

    public KthLargest(int k, int[] nums) {
        this.k = k;
        for (int num : nums) {
            values.add(num);
        }
    }

    public int add(int val) {
        values.add(val);
        Collections.sort(values);
        return values.get(values.size() - k);
    }
}

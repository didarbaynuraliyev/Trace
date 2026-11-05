class MedianFinder {
    private final List<Integer> values = new ArrayList<>();

    public MedianFinder() {
    }

    public void addNum(int num) {
        values.add(num);
    }

    public double findMedian() {
        Collections.sort(values);
        int n = values.size();
        if (n % 2 == 1) {
            return values.get(n / 2);
        }
        return (values.get(n / 2 - 1) + values.get(n / 2)) / 2.0;
    }
}

class Generator {
    static List<Map<String, Object>> generate(Random rnd) {
        return List.of(stream(rnd, false), stream(rnd, true));
    }

    private static Map<String, Object> stream(Random rnd, boolean descending) {
        int n = 100_000;
        List<String> ops = new ArrayList<>(List.of("MedianFinder"));
        List<List<Object>> args = new ArrayList<>();
        args.add(List.of());
        for (int i = 0; i < n; i++) {
            int value = descending ? 100_000 - 2 * i + rnd.nextInt(3) : rnd.nextInt(200_001) - 100_000;
            ops.add("addNum");
            args.add(List.of(value));
            ops.add("findMedian");
            args.add(List.of());
        }
        return Map.of("ops", ops, "args", args);
    }
}

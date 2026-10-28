class Generator {
    static List<Map<String, Object>> generate(Random rnd) {
        int n = 200_000;
        int[][] intervals = new int[n][];
        int last = 0;
        for (int i = 0; i < n; i++) {
            int start = last + 1 + rnd.nextInt(5);
            int end = start + rnd.nextInt(5);
            intervals[i] = new int[] {start, end};
            last = end;
        }
        List<Map<String, Object>> tests = new ArrayList<>();
        tests.add(Map.of("intervals", intervals, "newInterval", new int[] {intervals[n / 4][0], intervals[3 * n / 4][1]}));
        tests.add(Map.of("intervals", intervals, "newInterval", new int[] {last + 2, last + 3}));
        tests.add(Map.of("intervals", intervals, "newInterval", new int[] {0, last}));
        return tests;
    }
}

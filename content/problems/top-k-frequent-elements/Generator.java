class Generator {
    static List<Map<String, Object>> generate(Random rnd) {
        List<Map<String, Object>> tests = new ArrayList<>();
        int n = 100_000;
        tests.add(Map.of("nums", build(rnd, n, new int[] {12_345, -777, 99_999}, new int[] {30, 20, 10}), "k", 3));
        tests.add(Map.of("nums", build(rnd, n, new int[] {-424_243}, new int[] {2}), "k", 1));
        return tests;
    }

    private static int[] build(Random rnd, int n, int[] hot, int[] times) {
        int[] nums = new int[n];
        int at = 0;
        for (int h = 0; h < hot.length; h++) {
            for (int r = 0; r < times[h]; r++) nums[at++] = hot[h];
        }
        for (int i = 0; at < n; i++) nums[at++] = 2 * i - 90_000;
        for (int i = n - 1; i > 0; i--) {
            int j = rnd.nextInt(i + 1);
            int t = nums[i];
            nums[i] = nums[j];
            nums[j] = t;
        }
        return nums;
    }
}

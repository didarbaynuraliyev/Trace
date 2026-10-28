class Generator {
    static List<Map<String, Object>> generate(Random rnd) {
        List<Map<String, Object>> tests = new ArrayList<>();
        int n = 200_000;

        int[] run = new int[n];
        int base = -100_000 + rnd.nextInt(1_000);
        for (int i = 0; i < n; i++) run[i] = base + i;
        shuffle(run, rnd);
        tests.add(Map.of("nums", run));

        int[] repeated = new int[n];
        int half = n / 2;
        int start = 500_000_000;
        for (int i = 0; i < half; i++) repeated[i] = start;
        for (int i = half; i < n; i++) repeated[i] = start + (i - half + 1);
        shuffle(repeated, rnd);
        tests.add(Map.of("nums", repeated));
        return tests;
    }

    private static void shuffle(int[] a, Random rnd) {
        for (int i = a.length - 1; i > 0; i--) {
            int j = rnd.nextInt(i + 1);
            int t = a[i];
            a[i] = a[j];
            a[j] = t;
        }
    }
}

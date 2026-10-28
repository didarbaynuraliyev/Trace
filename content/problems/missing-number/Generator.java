class Generator {
    static List<Map<String, Object>> generate(Random rnd) {
        List<Map<String, Object>> tests = new ArrayList<>();
        int n = 300_000;
        for (int missing : new int[] {n, n - 1 - rnd.nextInt(1_000)}) {
            int[] nums = new int[n];
            int k = 0;
            for (int value = 0; value <= n; value++) {
                if (value != missing) nums[k++] = value;
            }
            for (int i = n - 1; i > 0; i--) {
                int j = rnd.nextInt(i + 1);
                int t = nums[i];
                nums[i] = nums[j];
                nums[j] = t;
            }
            tests.add(Map.of("nums", nums));
        }
        return tests;
    }
}

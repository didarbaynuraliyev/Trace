class Generator {
    static List<Map<String, Object>> generate(Random rnd) {
        List<Map<String, Object>> tests = new ArrayList<>();
        int n = 300_000;
        for (boolean duplicate : new boolean[] {false, true}) {
            int[] nums = new int[n];
            for (int i = 0; i < n; i++) nums[i] = i * 6_000 - 900_000_000 + rnd.nextInt(6_000);
            for (int i = n - 1; i > 0; i--) {
                int j = rnd.nextInt(i + 1);
                int t = nums[i];
                nums[i] = nums[j];
                nums[j] = t;
            }
            if (duplicate) nums[n - 1] = nums[n - 2];
            tests.add(Map.of("nums", nums));
        }
        return tests;
    }
}

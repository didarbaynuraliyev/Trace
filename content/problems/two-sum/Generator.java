class Generator {
    static List<Map<String, Object>> generate(Random rnd) {
        List<Map<String, Object>> tests = new ArrayList<>();
        for (int n : new int[] {100_000, 300_000}) {
            int[] nums = new int[n];
            for (int i = 0; i < n; i++) nums[i] = rnd.nextInt(1_000_000);
            boolean swap = rnd.nextBoolean();
            nums[n - 2] = swap ? 3_000_002 : 3_000_001;
            nums[n - 1] = swap ? 3_000_001 : 3_000_002;
            tests.add(Map.of("nums", nums, "target", 6_000_003));
        }
        return tests;
    }
}

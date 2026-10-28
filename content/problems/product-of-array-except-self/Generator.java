class Generator {
    static List<Map<String, Object>> generate(Random rnd) {
        List<Map<String, Object>> tests = new ArrayList<>();
        int n = 200_000;
        for (boolean withZero : new boolean[] {false, true}) {
            int[] nums = new int[n];
            for (int i = 0; i < n; i++) nums[i] = rnd.nextBoolean() ? 1 : -1;
            for (int r = 0; r < 10; r++) nums[rnd.nextInt(n)] = 2;
            for (int r = 0; r < 5; r++) nums[rnd.nextInt(n)] = -3;
            if (withZero) nums[n / 2 + rnd.nextInt(n / 4)] = 0;
            tests.add(Map.of("nums", nums));
        }
        return tests;
    }
}

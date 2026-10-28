class Generator {
    static List<Map<String, Object>> generate(Random rnd) {
        List<Map<String, Object>> tests = new ArrayList<>();
        tests.add(Map.of("nums", oddHalf(rnd, 2)));
        tests.add(Map.of("nums", oddHalf(rnd, 4)));
        int[] mixed = new int[200];
        int total = 0;
        for (int k = 0; k < 200; k++) {
            mixed[k] = 1 + rnd.nextInt(100);
            total += mixed[k];
        }
        if (total % 2 != 0) mixed[0] = mixed[0] == 100 ? 99 : mixed[0] + 1;
        tests.add(Map.of("nums", mixed));
        return tests;
    }

    private static int[] oddHalf(Random rnd, int step) {
        int[] nums = new int[200];
        int total = 0;
        for (int k = 0; k < 200; k++) {
            nums[k] = step * (1 + rnd.nextInt(100 / step));
            total += nums[k];
        }
        if (total % (2 * step) == 0) nums[0] = nums[0] == step ? 2 * step : nums[0] - step;
        return nums;
    }
}

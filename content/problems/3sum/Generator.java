class Generator {
    static List<Map<String, Object>> generate(Random rnd) {
        List<Map<String, Object>> tests = new ArrayList<>();
        int n = 3000;
        int[][] shapes = {{2400, 12}, {2100, 30}};
        for (int[] shape : shapes) {
            int negatives = shape[0];
            int planted = shape[1];
            int[] nums = new int[n];
            for (int k = 0; k < n - planted; k++) {
                int quarter = k < negatives ? -25_000 + rnd.nextInt(12_500) : rnd.nextInt(12_500);
                nums[k] = 4 * quarter + 1;
            }
            for (int k = n - planted; k < n; k++) nums[k] = 4 * (rnd.nextInt(41) - 20);
            for (int k = n - 1; k > 0; k--) {
                int j = rnd.nextInt(k + 1);
                int tmp = nums[k];
                nums[k] = nums[j];
                nums[j] = tmp;
            }
            tests.add(Map.of("nums", nums));
        }
        return tests;
    }
}

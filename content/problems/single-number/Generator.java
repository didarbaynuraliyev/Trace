class Generator {
    static List<Map<String, Object>> generate(Random rnd) {
        List<Map<String, Object>> tests = new ArrayList<>();
        int pairs = 149_999;
        for (boolean loneAtEnd : new boolean[] {true, false}) {
            int[] values = new int[pairs + 1];
            for (int k = 0; k <= pairs; k++) values[k] = k * 12_000 - 900_000_000 + rnd.nextInt(12_000);
            int[] nums = new int[2 * pairs + 1];
            for (int k = 0; k < pairs; k++) {
                nums[2 * k] = values[k];
                nums[2 * k + 1] = values[k];
            }
            nums[2 * pairs] = values[pairs];
            int shuffled = loneAtEnd ? 2 * pairs : 2 * pairs + 1;
            for (int i = shuffled - 1; i > 0; i--) {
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

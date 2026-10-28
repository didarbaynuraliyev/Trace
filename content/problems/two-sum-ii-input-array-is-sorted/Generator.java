class Generator {
    static List<Map<String, Object>> generate(Random rnd) {
        List<Map<String, Object>> tests = new ArrayList<>();
        for (int n : new int[] {200_000, 300_000}) {
            int[] numbers = new int[n];
            int value = -180_000_000;
            for (int k = 0; k < n; k++) {
                value += 4 * (1 + rnd.nextInt(600));
                numbers[k] = value;
            }
            int first = n / 2 + rnd.nextInt(n / 10);
            int second = first + 1 + rnd.nextInt(n / 4);
            numbers[first] += 1;
            numbers[second] += 2;
            tests.add(Map.of("numbers", numbers, "target", numbers[first] + numbers[second]));
        }
        return tests;
    }
}

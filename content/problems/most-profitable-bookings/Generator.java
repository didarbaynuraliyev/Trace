class Generator {
    static List<Map<String, Object>> generate(Random rnd) {
        List<Map<String, Object>> tests = new ArrayList<>();
        tests.add(bookings(rnd, 100_000, 999_000_000, 1, 1_000_000));
        tests.add(bookings(rnd, 100_000, 500_000_000, 400_000_000, 500_000_000));
        tests.add(backToBack(rnd, 200_000));
        return tests;
    }

    private static Map<String, Object> bookings(Random rnd, int n, int latestStart, int minLength, int maxLength) {
        int[] start = new int[n];
        int[] end = new int[n];
        int[] fee = new int[n];
        for (int i = 0; i < n; i++) {
            start[i] = rnd.nextInt(latestStart + 1);
            end[i] = start[i] + minLength + rnd.nextInt(maxLength - minLength + 1);
            fee[i] = 1 + rnd.nextInt(1_000_000_000);
        }
        return Map.of("start", start, "end", end, "fee", fee);
    }

    private static Map<String, Object> backToBack(Random rnd, int n) {
        int[] order = new int[n];
        for (int i = 0; i < n; i++) {
            order[i] = i;
        }
        for (int i = n - 1; i > 0; i--) {
            int j = rnd.nextInt(i + 1);
            int swap = order[i];
            order[i] = order[j];
            order[j] = swap;
        }
        int[] start = new int[n];
        int[] end = new int[n];
        int[] fee = new int[n];
        for (int i = 0; i < n; i++) {
            start[i] = order[i] * 5_000;
            end[i] = start[i] + 5_000;
            fee[i] = 1_000_000_000 - rnd.nextInt(1_000);
        }
        return Map.of("start", start, "end", end, "fee", fee);
    }
}

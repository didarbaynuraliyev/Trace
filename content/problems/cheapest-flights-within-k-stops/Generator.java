class Generator {
    static List<Map<String, Object>> generate(Random rnd) {
        int n = 100;
        int[][] flights = dense(n, rnd);
        return List.of(
                Map.of("n", n, "flights", flights, "src", 0, "dst", n - 1, "k", n - 2),
                Map.of("n", n, "flights", flights, "src", 0, "dst", n - 1, "k", 12));
    }

    static int[][] dense(int n, Random rnd) {
        List<int[]> flights = new ArrayList<>();
        for (int from = 0; from < n; from++) {
            for (int to = from + 1; to < n; to++) {
                int gap = to - from;
                flights.add(new int[] {from, to, Math.min(10_000, 3 * gap * gap + 1 + rnd.nextInt(20))});
            }
        }
        Collections.shuffle(flights, rnd);
        return flights.toArray(new int[0][]);
    }
}

class Generator {
    static List<Map<String, Object>> generate(Random rnd) {
        int n = 100_000;
        List<Integer> nodes = new ArrayList<>();
        for (int i = 0; i < n; i++) {
            nodes.add(i);
        }
        Collections.shuffle(nodes, rnd);
        int[][] path = new int[n - 1][];
        for (int i = 0; i + 1 < n; i++) {
            path[i] = rnd.nextBoolean() ? new int[] {nodes.get(i), nodes.get(i + 1)} : new int[] {nodes.get(i + 1), nodes.get(i)};
        }
        int[][] loop = new int[n - 1][];
        for (int i = 0; i + 2 < n; i++) {
            loop[i] = path[i];
        }
        loop[n - 2] = new int[] {nodes.get(n - 2), nodes.get(0)};
        return List.of(Map.of("n", n, "edges", path), Map.of("n", n, "edges", loop));
    }
}

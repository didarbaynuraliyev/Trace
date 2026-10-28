class Generator {
    static List<Map<String, Object>> generate(Random rnd) {
        int n = 100_000;
        List<Integer> nodes = new ArrayList<>();
        for (int i = 0; i < n; i++) {
            nodes.add(i);
        }
        Collections.shuffle(nodes, rnd);
        List<int[]> path = new ArrayList<>();
        for (int i = 0; i + 1 < n; i++) {
            path.add(new int[] {nodes.get(i), nodes.get(i + 1)});
        }
        Collections.shuffle(path, rnd);
        Set<Long> seen = new HashSet<>();
        List<int[]> scattered = new ArrayList<>();
        while (scattered.size() < 90_000) {
            int a = rnd.nextInt(n);
            int b = rnd.nextInt(n);
            if (a != b && seen.add((long) Math.min(a, b) * n + Math.max(a, b))) {
                scattered.add(new int[] {a, b});
            }
        }
        return List.of(
                Map.of("n", n, "edges", path.toArray(new int[0][])),
                Map.of("n", n, "edges", scattered.toArray(new int[0][])));
    }
}

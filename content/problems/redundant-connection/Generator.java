class Generator {
    static List<Map<String, Object>> generate(Random rnd) {
        int n = 100_000;
        List<Integer> nodes = new ArrayList<>();
        for (int i = 1; i <= n; i++) {
            nodes.add(i);
        }
        Collections.shuffle(nodes, rnd);
        List<int[]> path = new ArrayList<>();
        for (int i = 0; i + 1 < n; i++) {
            path.add(new int[] {nodes.get(i), nodes.get(i + 1)});
        }
        List<int[]> lateLoop = new ArrayList<>(path);
        lateLoop.add(new int[] {nodes.get(n - 1), nodes.get(0)});
        List<int[]> earlyLoop = new ArrayList<>(path);
        earlyLoop.add(2, new int[] {nodes.get(0), nodes.get(2)});
        return List.of(
                Map.of("edges", lateLoop.toArray(new int[0][])),
                Map.of("edges", earlyLoop.toArray(new int[0][])));
    }
}

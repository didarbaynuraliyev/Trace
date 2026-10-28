class Generator {
    static List<Map<String, Object>> generate(Random rnd) {
        int n = 100_000;
        List<int[]> edges = new ArrayList<>();
        for (int i = 1; i < n; i++) {
            edges.add(new int[] {i, i - 1});
            edges.add(new int[] {i, rnd.nextInt(i)});
        }
        int[][] acyclic = edges.toArray(new int[0][]);
        edges.add(new int[] {0, n - 1});
        int[][] cyclic = edges.toArray(new int[0][]);
        return List.of(Map.of("numCourses", n, "prerequisites", acyclic), Map.of("numCourses", n, "prerequisites", cyclic));
    }
}

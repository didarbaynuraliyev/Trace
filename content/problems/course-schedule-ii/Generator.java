class Generator {
    static List<Map<String, Object>> generate(Random rnd) {
        int n = 100_000;
        List<int[]> pairs = new ArrayList<>();
        for (int i = n - 2; i >= 0; i--) {
            pairs.add(new int[] {i, i + 1});
            if (i < n - 2) {
                pairs.add(new int[] {i, i + 2 + rnd.nextInt(n - i - 2)});
            }
        }
        Collections.shuffle(pairs, rnd);
        int[][] acyclic = pairs.toArray(new int[0][]);
        pairs.add(new int[] {n - 1, 0});
        int[][] cyclic = pairs.toArray(new int[0][]);
        return List.of(Map.of("numCourses", n, "prerequisites", acyclic), Map.of("numCourses", n, "prerequisites", cyclic));
    }
}

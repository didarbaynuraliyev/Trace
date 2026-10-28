class Generator {
    static List<Map<String, Object>> generate(Random rnd) {
        int n = 1000;
        int empty = Integer.MAX_VALUE;
        int[][] scattered = new int[n][n];
        int[][] column = new int[n][n];
        for (int r = 0; r < n; r++) {
            for (int c = 0; c < n; c++) {
                int roll = rnd.nextInt(100);
                scattered[r][c] = roll < 20 ? -1 : roll < 22 ? 0 : empty;
                column[r][c] = c == 0 ? 0 : empty;
            }
        }
        return List.of(Map.of("rooms", scattered), Map.of("rooms", column));
    }
}

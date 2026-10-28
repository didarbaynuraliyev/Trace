class Generator {
    static List<Map<String, Object>> generate(Random rnd) {
        int n = 300;
        int[][] snake = new int[n][n];
        int[][] random = new int[n][n];
        for (int r = 0; r < n; r++) {
            for (int c = 0; c < n; c++) {
                boolean corridor = r % 2 == 0 || (r % 4 == 1 ? c == n - 1 : c == 0);
                snake[r][c] = corridor ? 1 : 0;
                int roll = rnd.nextInt(1000);
                random[r][c] = roll < 2 ? 2 : roll < 850 ? 1 : 0;
            }
        }
        snake[0][0] = 2;
        return List.of(Map.of("grid", snake), Map.of("grid", random));
    }
}

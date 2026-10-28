class Generator {
    static List<Map<String, Object>> generate(Random rnd) {
        int n = 300;
        int[][] random = new int[n][n];
        int[][] snake = new int[n][n];
        for (int r = 0; r < n; r++) {
            for (int c = 0; c < n; c++) {
                random[r][c] = rnd.nextInt(100) < 70 ? 1 : 0;
                boolean corridor = r % 2 == 0 || (r % 4 == 1 ? c == n - 1 : c == 0);
                snake[r][c] = corridor ? 1 : 0;
            }
        }
        snake[n / 2][n / 3] = 0;
        return List.of(Map.of("grid", random), Map.of("grid", snake));
    }
}

class Generator {
    static List<Map<String, Object>> generate(Random rnd) {
        int n = 1000;
        char[][] random = new char[n][n];
        char[][] snake = new char[n][n];
        char[][] checker = new char[n][n];
        for (int r = 0; r < n; r++) {
            for (int c = 0; c < n; c++) {
                random[r][c] = rnd.nextInt(100) < 45 ? '1' : '0';
                boolean corridor = r % 2 == 0 || (r % 4 == 1 ? c == n - 1 : c == 0);
                snake[r][c] = corridor ? '1' : '0';
                checker[r][c] = (r + c) % 2 == 0 ? '1' : '0';
            }
        }
        return List.of(Map.of("grid", random), Map.of("grid", snake), Map.of("grid", checker));
    }
}

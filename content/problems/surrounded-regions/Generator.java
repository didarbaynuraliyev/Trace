class Generator {
    static List<Map<String, Object>> generate(Random rnd) {
        int n = 200;
        char[][] fenced = new char[n][n];
        char[][] snake = new char[n][n];
        char[][] scattered = new char[n][n];
        for (int r = 0; r < n; r++) {
            for (int c = 0; c < n; c++) {
                boolean edge = r == 0 || c == 0 || r == n - 1 || c == n - 1;
                boolean corridor = r % 2 == 1 || (r % 4 == 2 ? c == n - 2 : c == 1);
                fenced[r][c] = edge ? 'X' : 'O';
                snake[r][c] = !edge && corridor ? 'O' : 'X';
                scattered[r][c] = rnd.nextInt(100) < 60 ? 'O' : 'X';
            }
        }
        snake[n - 2][n - 1] = 'O';
        return List.of(Map.of("board", fenced), Map.of("board", snake), Map.of("board", scattered));
    }
}

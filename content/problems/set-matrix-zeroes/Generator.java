class Generator {
    static List<Map<String, Object>> generate(Random rnd) {
        List<Map<String, Object>> tests = new ArrayList<>();
        tests.add(Map.of("matrix", blocks(rnd, 2400, 2400)));
        tests.add(Map.of("matrix", blocks(rnd, 3000, 2000)));
        return tests;
    }

    private static int[][] blocks(Random rnd, int rows, int cols) {
        boolean[] zeroRow = new boolean[rows];
        boolean[] zeroCol = new boolean[cols];
        for (int r = 0; r < rows; r++) zeroRow[r] = rnd.nextInt(2) == 0;
        for (int c = 0; c < cols; c++) zeroCol[c] = rnd.nextInt(2) == 0;
        zeroRow[0] = false;
        zeroCol[0] = false;
        zeroRow[rows - 1] = true;
        zeroCol[cols - 1] = true;
        int[][] matrix = new int[rows][cols];
        for (int r = 0; r < rows; r++) {
            for (int c = 0; c < cols; c++) {
                matrix[r][c] = zeroRow[r] && zeroCol[c] ? 0 : 1 + rnd.nextInt(99);
            }
        }
        return matrix;
    }
}

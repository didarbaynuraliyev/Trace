class Generator {
    static List<Map<String, Object>> generate(Random rnd) {
        int n = 300;
        int[][] slope = new int[n][n];
        int[][] plateaus = new int[n][n];
        for (int r = 0; r < n; r++) {
            for (int c = 0; c < n; c++) {
                slope[r][c] = r + c;
                plateaus[r][c] = rnd.nextInt(4);
            }
        }
        return List.of(Map.of("heights", slope), Map.of("heights", plateaus));
    }
}

class Generator {
    static List<Map<String, Object>> generate(Random rnd) {
        List<Map<String, Object>> tests = new ArrayList<>();
        int size = 200;
        tests.add(Map.of("matrix", snake(size, rnd.nextInt(1000))));
        tests.add(Map.of("matrix", spiral(size)));
        tests.add(Map.of("matrix", noise(size, rnd)));
        return tests;
    }

    private static int[][] snake(int size, int start) {
        int[][] grid = new int[size][size];
        int value = start;
        for (int r = 0; r < size; r++) {
            for (int k = 0; k < size; k++) {
                int c = r % 2 == 0 ? k : size - 1 - k;
                grid[r][c] = value++;
            }
        }
        return grid;
    }

    private static int[][] spiral(int size) {
        int[][] grid = new int[size][size];
        int top = 0;
        int bottom = size - 1;
        int left = 0;
        int right = size - 1;
        int value = 1;
        while (top <= bottom && left <= right) {
            for (int c = left; c <= right; c++) grid[top][c] = value++;
            for (int r = top + 1; r <= bottom; r++) grid[r][right] = value++;
            if (top < bottom) for (int c = right - 1; c >= left; c--) grid[bottom][c] = value++;
            if (left < right) for (int r = bottom - 1; r > top; r--) grid[r][left] = value++;
            top++;
            bottom--;
            left++;
            right--;
        }
        return grid;
    }

    private static int[][] noise(int size, Random rnd) {
        int[][] grid = new int[size][size];
        for (int r = 0; r < size; r++) {
            for (int c = 0; c < size; c++) {
                grid[r][c] = rnd.nextInt(1000);
            }
        }
        return grid;
    }
}

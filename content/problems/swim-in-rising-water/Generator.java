class Generator {
    static List<Map<String, Object>> generate(Random rnd) {
        int n = 500;
        return List.of(Map.of("grid", walled(n, rnd)), Map.of("grid", shuffled(n, rnd)));
    }

    static int[][] walled(int n, Random rnd) {
        int wall = n / 2;
        int[] low = range(0, wall * n, rnd);
        int[] middle = range(wall * n, n * n - n, rnd);
        int[] high = range(n * n - n, n * n, rnd);
        int lowest = 0;
        for (int i = 1; i < middle.length; i++) {
            if (middle[i] < middle[lowest]) {
                lowest = i;
            }
        }
        int swap = middle[lowest];
        middle[lowest] = middle[middle.length - 1];
        middle[middle.length - 1] = swap;
        int[][] grid = new int[n][n];
        for (int r = 0; r < n; r++) {
            for (int c = 0; c < n; c++) {
                grid[r][c] = r < wall ? low[r * n + c] : r == wall ? high[c] : middle[(r - wall - 1) * n + c];
            }
        }
        return grid;
    }

    static int[][] shuffled(int n, Random rnd) {
        int[] values = range(0, n * n, rnd);
        int[][] grid = new int[n][n];
        for (int r = 0; r < n; r++) {
            System.arraycopy(values, r * n, grid[r], 0, n);
        }
        return grid;
    }

    static int[] range(int from, int to, Random rnd) {
        int[] values = new int[to - from];
        for (int i = 0; i < values.length; i++) {
            values[i] = from + i;
        }
        for (int i = values.length - 1; i > 0; i--) {
            int j = rnd.nextInt(i + 1);
            int t = values[i];
            values[i] = values[j];
            values[j] = t;
        }
        return values;
    }
}

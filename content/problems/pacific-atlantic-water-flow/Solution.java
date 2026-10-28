class Solution {
    private static final int[][] DIRECTIONS = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};

    public List<List<Integer>> pacificAtlantic(int[][] heights) {
        int rows = heights.length;
        int cols = heights[0].length;
        boolean[][] pacific = new boolean[rows][cols];
        boolean[][] atlantic = new boolean[rows][cols];
        Deque<int[]> pacificQueue = new ArrayDeque<>();
        Deque<int[]> atlanticQueue = new ArrayDeque<>();
        for (int r = 0; r < rows; r++) {
            reach(r, 0, pacific, pacificQueue);
            reach(r, cols - 1, atlantic, atlanticQueue);
        }
        for (int c = 0; c < cols; c++) {
            reach(0, c, pacific, pacificQueue);
            reach(rows - 1, c, atlantic, atlanticQueue);
        }
        climb(heights, pacific, pacificQueue);
        climb(heights, atlantic, atlanticQueue);
        List<List<Integer>> both = new ArrayList<>();
        for (int r = 0; r < rows; r++) {
            for (int c = 0; c < cols; c++) {
                if (pacific[r][c] && atlantic[r][c]) {
                    both.add(List.of(r, c));
                }
            }
        }
        return both;
    }

    private void reach(int r, int c, boolean[][] reached, Deque<int[]> queue) {
        if (!reached[r][c]) {
            reached[r][c] = true;
            queue.add(new int[] {r, c});
        }
    }

    private void climb(int[][] heights, boolean[][] reached, Deque<int[]> queue) {
        while (!queue.isEmpty()) {
            int[] cell = queue.poll();
            for (int[] d : DIRECTIONS) {
                int r = cell[0] + d[0];
                int c = cell[1] + d[1];
                if (r >= 0 && r < heights.length && c >= 0 && c < heights[0].length
                        && heights[r][c] >= heights[cell[0]][cell[1]]) {
                    reach(r, c, reached, queue);
                }
            }
        }
    }
}

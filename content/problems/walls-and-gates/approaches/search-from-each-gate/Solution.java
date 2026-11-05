class Solution {
    private static final int[][] DIRECTIONS = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};

    public void wallsAndGates(int[][] rooms) {
        for (int r = 0; r < rooms.length; r++) {
            for (int c = 0; c < rooms[0].length; c++) {
                if (rooms[r][c] == 0) {
                    spreadFrom(rooms, r, c);
                }
            }
        }
    }

    private void spreadFrom(int[][] rooms, int gateRow, int gateCol) {
        Deque<int[]> queue = new ArrayDeque<>();
        queue.add(new int[] {gateRow, gateCol});
        while (!queue.isEmpty()) {
            int[] cell = queue.poll();
            int next = rooms[cell[0]][cell[1]] + 1;
            for (int[] d : DIRECTIONS) {
                int nr = cell[0] + d[0];
                int nc = cell[1] + d[1];
                if (nr >= 0 && nr < rooms.length && nc >= 0 && nc < rooms[0].length && rooms[nr][nc] > next) {
                    rooms[nr][nc] = next;
                    queue.add(new int[] {nr, nc});
                }
            }
        }
    }
}

class Solution {
    public void setZeroes(int[][] matrix) {
        int rows = matrix.length;
        int cols = matrix[0].length;
        int[][] original = new int[rows][];
        for (int r = 0; r < rows; r++) {
            original[r] = matrix[r].clone();
        }
        for (int r = 0; r < rows; r++) {
            for (int c = 0; c < cols; c++) {
                if (original[r][c] != 0) {
                    continue;
                }
                for (int k = 0; k < cols; k++) {
                    matrix[r][k] = 0;
                }
                for (int k = 0; k < rows; k++) {
                    matrix[k][c] = 0;
                }
            }
        }
    }
}

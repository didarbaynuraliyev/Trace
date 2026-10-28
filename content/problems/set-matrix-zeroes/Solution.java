class Solution {
    public void setZeroes(int[][] matrix) {
        boolean firstRowHasZero = recordZeroes(matrix);
        for (int r = 1; r < matrix.length; r++) {
            for (int c = 1; c < matrix[0].length; c++) {
                if (matrix[r][0] == 0 || matrix[0][c] == 0) {
                    matrix[r][c] = 0;
                }
            }
        }
        if (matrix[0][0] == 0) {
            for (int r = 0; r < matrix.length; r++) {
                matrix[r][0] = 0;
            }
        }
        if (firstRowHasZero) {
            Arrays.fill(matrix[0], 0);
        }
    }

    private boolean recordZeroes(int[][] matrix) {
        boolean firstRowHasZero = false;
        for (int r = 0; r < matrix.length; r++) {
            for (int c = 0; c < matrix[0].length; c++) {
                if (matrix[r][c] != 0) {
                    continue;
                }
                matrix[0][c] = 0;
                if (r == 0) {
                    firstRowHasZero = true;
                } else {
                    matrix[r][0] = 0;
                }
            }
        }
        return firstRowHasZero;
    }
}

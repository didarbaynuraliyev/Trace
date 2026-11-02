class Solution {
    public boolean searchMatrix(int[][] matrix, int target) {
        int r = 0;
        int c = matrix[0].length - 1;
        while (r < matrix.length && c >= 0) {
            int value = matrix[r][c];
            if (value == target) {
                return true;
            }
            if (value < target) {
                r++;
            } else {
                c--;
            }
        }
        return false;
    }
}

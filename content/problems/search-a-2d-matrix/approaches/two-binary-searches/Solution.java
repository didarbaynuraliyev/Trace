class Solution {
    public boolean searchMatrix(int[][] matrix, int target) {
        int cols = matrix[0].length;
        int top = 0;
        int bot = matrix.length - 1;
        int row = -1;
        while (top <= bot) {
            int midRow = top + (bot - top) / 2;
            if (target < matrix[midRow][0]) {
                bot = midRow - 1;
            } else if (target > matrix[midRow][cols - 1]) {
                top = midRow + 1;
            } else {
                row = midRow;
                break;
            }
        }
        if (row == -1) {
            return false;
        }
        int lo = 0;
        int hi = cols - 1;
        while (lo <= hi) {
            int mid = lo + (hi - lo) / 2;
            if (matrix[row][mid] == target) {
                return true;
            }
            if (matrix[row][mid] < target) {
                lo = mid + 1;
            } else {
                hi = mid - 1;
            }
        }
        return false;
    }
}

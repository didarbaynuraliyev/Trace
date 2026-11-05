class Solution {
    public void rotate(int[][] matrix) {
        int n = matrix.length;
        for (int layer = 0; layer < n / 2; layer++) {
            int last = n - 1 - layer;
            for (int i = layer; i < last; i++) {
                int mirror = n - 1 - i;
                int temp = matrix[layer][i];
                matrix[layer][i] = matrix[mirror][layer];
                matrix[mirror][layer] = matrix[last][mirror];
                matrix[last][mirror] = matrix[i][last];
                matrix[i][last] = temp;
            }
        }
    }
}

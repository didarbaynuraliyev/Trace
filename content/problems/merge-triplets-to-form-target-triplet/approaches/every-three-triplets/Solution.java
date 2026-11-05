class Solution {
    public boolean mergeTriplets(int[][] triplets, int[] target) {
        int n = triplets.length;
        for (int i = 0; i < n; i++) {
            for (int j = i; j < n; j++) {
                for (int k = j; k < n; k++) {
                    int[] merged = new int[3];
                    for (int p = 0; p < 3; p++) {
                        merged[p] = Math.max(triplets[i][p], Math.max(triplets[j][p], triplets[k][p]));
                    }
                    if (Arrays.equals(merged, target)) {
                        return true;
                    }
                }
            }
        }
        return false;
    }
}

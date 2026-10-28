class Solution {
    public boolean mergeTriplets(int[][] triplets, int[] target) {
        int[] merged = new int[3];
        for (int[] t : triplets) {
            if (t[0] > target[0] || t[1] > target[1] || t[2] > target[2]) {
                continue;
            }
            for (int k = 0; k < 3; k++) {
                merged[k] = Math.max(merged[k], t[k]);
            }
        }
        return Arrays.equals(merged, target);
    }
}

class Solution {
    public int eraseOverlapIntervals(int[][] intervals) {
        Arrays.sort(intervals, (a, b) -> Integer.compare(a[0], b[0]));
        int n = intervals.length;
        int[] kept = new int[n];
        int most = 0;
        for (int i = 0; i < n; i++) {
            kept[i] = 1;
            for (int j = 0; j < i; j++) {
                if (intervals[j][1] <= intervals[i][0]) {
                    kept[i] = Math.max(kept[i], kept[j] + 1);
                }
            }
            most = Math.max(most, kept[i]);
        }
        return n - most;
    }
}

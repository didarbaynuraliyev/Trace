class Solution {
    public long maxFees(int[] start, int[] end, int[] fee) {
        int n = start.length;
        int[][] bookings = new int[n][];
        for (int i = 0; i < n; i++) {
            bookings[i] = new int[] {start[i], end[i], fee[i]};
        }
        Arrays.sort(bookings, (a, b) -> Integer.compare(a[1], b[1]));
        int[] ends = new int[n];
        for (int i = 0; i < n; i++) {
            ends[i] = bookings[i][1];
        }
        long[] best = new long[n + 1];
        for (int i = 1; i <= n; i++) {
            int[] booking = bookings[i - 1];
            int fitting = countEndingBy(ends, booking[0]);
            best[i] = Math.max(best[i - 1], best[fitting] + booking[2]);
        }
        return best[n];
    }

    private int countEndingBy(int[] ends, int time) {
        int lo = 0;
        int hi = ends.length;
        while (lo < hi) {
            int mid = (lo + hi) >>> 1;
            if (ends[mid] <= time) {
                lo = mid + 1;
            } else {
                hi = mid;
            }
        }
        return lo;
    }
}

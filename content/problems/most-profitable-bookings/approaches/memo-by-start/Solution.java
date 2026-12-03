class Solution {
    private int[][] bookings;
    private int[] starts;
    private long[] memo;

    public long maxFees(int[] start, int[] end, int[] fee) {
        int n = start.length;
        bookings = new int[n][];
        for (int i = 0; i < n; i++) {
            bookings[i] = new int[] {start[i], end[i], fee[i]};
        }
        Arrays.sort(bookings, (a, b) -> Integer.compare(a[0], b[0]));
        starts = new int[n];
        for (int i = 0; i < n; i++) {
            starts[i] = bookings[i][0];
        }
        memo = new long[n];
        Arrays.fill(memo, -1);
        return best(0);
    }

    private long best(int i) {
        if (i == bookings.length) {
            return 0;
        }
        if (memo[i] >= 0) {
            return memo[i];
        }
        long skip = best(i + 1);
        long take = bookings[i][2] + best(firstStartingFrom(bookings[i][1]));
        memo[i] = Math.max(skip, take);
        return memo[i];
    }

    private int firstStartingFrom(int time) {
        int lo = 0;
        int hi = starts.length;
        while (lo < hi) {
            int mid = (lo + hi) >>> 1;
            if (starts[mid] < time) {
                lo = mid + 1;
            } else {
                hi = mid;
            }
        }
        return lo;
    }
}

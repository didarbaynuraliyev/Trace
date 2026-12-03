class Solution {
    public long maxFees(int[] start, int[] end, int[] fee) {
        int n = start.length;
        int[][] bookings = new int[n][];
        for (int i = 0; i < n; i++) {
            bookings[i] = new int[] {start[i], end[i], fee[i]};
        }
        Arrays.sort(bookings, (a, b) -> Integer.compare(a[1], b[1]));
        long[] bestEndingWith = new long[n];
        long answer = 0;
        for (int i = 0; i < n; i++) {
            long before = 0;
            for (int j = 0; j < i; j++) {
                if (bookings[j][1] <= bookings[i][0]) {
                    before = Math.max(before, bestEndingWith[j]);
                }
            }
            bestEndingWith[i] = before + bookings[i][2];
            answer = Math.max(answer, bestEndingWith[i]);
        }
        return answer;
    }
}

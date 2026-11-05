class Solution {
    public int[] minInterval(int[][] intervals, int[] queries) {
        int[] answer = new int[queries.length];
        for (int k = 0; k < queries.length; k++) {
            int q = queries[k];
            int best = -1;
            for (int[] interval : intervals) {
                if (interval[0] <= q && q <= interval[1]) {
                    int size = interval[1] - interval[0] + 1;
                    if (best == -1 || size < best) {
                        best = size;
                    }
                }
            }
            answer[k] = best;
        }
        return answer;
    }
}

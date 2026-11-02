class Solution {
    private static final int INF = Integer.MAX_VALUE / 2;

    public int networkDelayTime(int[][] times, int n, int k) {
        int[][] dist = new int[n + 1][n + 1];
        for (int i = 1; i <= n; i++) {
            Arrays.fill(dist[i], INF);
            dist[i][i] = 0;
        }
        for (int[] t : times) {
            dist[t[0]][t[1]] = t[2];
        }
        for (int via = 1; via <= n; via++) {
            for (int from = 1; from <= n; from++) {
                for (int to = 1; to <= n; to++) {
                    if (dist[from][via] + dist[via][to] < dist[from][to]) {
                        dist[from][to] = dist[from][via] + dist[via][to];
                    }
                }
            }
        }
        int latest = 0;
        for (int node = 1; node <= n; node++) {
            latest = Math.max(latest, dist[k][node]);
        }
        return latest == INF ? -1 : latest;
    }
}

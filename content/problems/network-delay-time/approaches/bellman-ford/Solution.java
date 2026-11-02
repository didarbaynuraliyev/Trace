class Solution {
    public int networkDelayTime(int[][] times, int n, int k) {
        int[] dist = new int[n + 1];
        Arrays.fill(dist, Integer.MAX_VALUE);
        dist[k] = 0;
        for (int round = 1; round < n; round++) {
            boolean changed = false;
            for (int[] t : times) {
                if (dist[t[0]] != Integer.MAX_VALUE && dist[t[0]] + t[2] < dist[t[1]]) {
                    dist[t[1]] = dist[t[0]] + t[2];
                    changed = true;
                }
            }
            if (!changed) {
                break;
            }
        }
        int latest = 0;
        for (int node = 1; node <= n; node++) {
            latest = Math.max(latest, dist[node]);
        }
        return latest == Integer.MAX_VALUE ? -1 : latest;
    }
}

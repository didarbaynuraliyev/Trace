class Solution {
    public int networkDelayTime(int[][] times, int n, int k) {
        List<List<int[]>> links = buildLinks(times, n);
        int[] dist = new int[n + 1];
        Arrays.fill(dist, Integer.MAX_VALUE);
        dist[k] = 0;
        PriorityQueue<int[]> heap = new PriorityQueue<>((a, b) -> Integer.compare(a[1], b[1]));
        heap.offer(new int[] {k, 0});
        int reached = 0;
        int latest = 0;
        while (!heap.isEmpty()) {
            int[] top = heap.poll();
            int node = top[0];
            int time = top[1];
            if (time > dist[node]) {
                continue;
            }
            reached++;
            latest = time;
            for (int[] link : links.get(node)) {
                int next = link[0];
                int arrival = time + link[1];
                if (arrival < dist[next]) {
                    dist[next] = arrival;
                    heap.offer(new int[] {next, arrival});
                }
            }
        }
        return reached == n ? latest : -1;
    }

    private List<List<int[]>> buildLinks(int[][] times, int n) {
        List<List<int[]>> links = new ArrayList<>();
        for (int i = 0; i <= n; i++) {
            links.add(new ArrayList<>());
        }
        for (int[] t : times) {
            links.get(t[0]).add(new int[] {t[1], t[2]});
        }
        return links;
    }
}

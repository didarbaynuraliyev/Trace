class Solution {
    public int findCheapestPrice(int n, int[][] flights, int src, int dst, int k) {
        List<List<int[]>> out = new ArrayList<>();
        for (int i = 0; i < n; i++) {
            out.add(new ArrayList<>());
        }
        for (int[] flight : flights) {
            out.get(flight[0]).add(new int[] {flight[1], flight[2]});
        }
        int[] fewestFlights = new int[n];
        Arrays.fill(fewestFlights, Integer.MAX_VALUE);
        PriorityQueue<int[]> heap = new PriorityQueue<>((a, b) -> Integer.compare(a[0], b[0]));
        heap.offer(new int[] {0, src, 0});
        while (!heap.isEmpty()) {
            int[] top = heap.poll();
            int price = top[0];
            int city = top[1];
            int used = top[2];
            if (city == dst) {
                return price;
            }
            if (used >= fewestFlights[city] || used == k + 1) {
                continue;
            }
            fewestFlights[city] = used;
            for (int[] flight : out.get(city)) {
                heap.offer(new int[] {price + flight[1], flight[0], used + 1});
            }
        }
        return -1;
    }
}

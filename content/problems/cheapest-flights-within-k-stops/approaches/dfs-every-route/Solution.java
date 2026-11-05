class Solution {
    public int findCheapestPrice(int n, int[][] flights, int src, int dst, int k) {
        List<List<int[]>> out = new ArrayList<>();
        for (int i = 0; i < n; i++) {
            out.add(new ArrayList<>());
        }
        for (int[] flight : flights) {
            out.get(flight[0]).add(new int[] {flight[1], flight[2]});
        }
        int best = cheapest(out, src, dst, k + 1);
        return best == Integer.MAX_VALUE ? -1 : best;
    }

    private int cheapest(List<List<int[]>> out, int city, int dst, int flightsLeft) {
        if (city == dst) {
            return 0;
        }
        if (flightsLeft == 0) {
            return Integer.MAX_VALUE;
        }
        int best = Integer.MAX_VALUE;
        for (int[] flight : out.get(city)) {
            int rest = cheapest(out, flight[0], dst, flightsLeft - 1);
            if (rest != Integer.MAX_VALUE) {
                best = Math.min(best, flight[1] + rest);
            }
        }
        return best;
    }
}

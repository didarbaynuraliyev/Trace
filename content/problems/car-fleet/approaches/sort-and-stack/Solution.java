class Solution {
    public int carFleet(int target, int[] position, int[] speed) {
        int n = position.length;
        int[][] cars = new int[n][];
        for (int i = 0; i < n; i++) {
            cars[i] = new int[] {position[i], speed[i]};
        }
        Arrays.sort(cars, (a, b) -> Integer.compare(b[0], a[0]));
        Deque<Double> fleets = new ArrayDeque<>();
        for (int[] car : cars) {
            double arrival = (double) (target - car[0]) / car[1];
            if (fleets.isEmpty() || arrival > fleets.peek()) {
                fleets.push(arrival);
            }
        }
        return fleets.size();
    }
}

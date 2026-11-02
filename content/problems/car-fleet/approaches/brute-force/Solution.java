class Solution {
    public int carFleet(int target, int[] position, int[] speed) {
        int n = position.length;
        int fleets = 0;
        for (int i = 0; i < n; i++) {
            double myArrival = (double) (target - position[i]) / speed[i];
            boolean caught = false;
            for (int j = 0; j < n; j++) {
                if (position[j] > position[i]) {
                    double aheadArrival = (double) (target - position[j]) / speed[j];
                    if (aheadArrival >= myArrival) {
                        caught = true;
                        break;
                    }
                }
            }
            if (!caught) {
                fleets++;
            }
        }
        return fleets;
    }
}

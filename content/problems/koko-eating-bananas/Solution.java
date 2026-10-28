class Solution {
    public int minEatingSpeed(int[] piles, int h) {
        int lo = 1;
        int hi = 0;
        for (int pile : piles) {
            hi = Math.max(hi, pile);
        }
        while (lo < hi) {
            int speed = lo + (hi - lo) / 2;
            if (hoursAt(piles, speed) <= h) {
                hi = speed;
            } else {
                lo = speed + 1;
            }
        }
        return lo;
    }

    private long hoursAt(int[] piles, int speed) {
        long hours = 0;
        for (int pile : piles) {
            hours += (pile + speed - 1) / speed;
        }
        return hours;
    }
}

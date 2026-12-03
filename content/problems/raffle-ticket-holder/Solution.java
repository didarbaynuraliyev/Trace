class Raffle {
    private final long[] lastTicket;

    public Raffle(int[] tickets) {
        lastTicket = new long[tickets.length];
        long total = 0;
        for (int person = 0; person < tickets.length; person++) {
            total += tickets[person];
            lastTicket[person] = total;
        }
    }

    public int holder(long ticket) {
        int lo = 0;
        int hi = lastTicket.length - 1;
        while (lo < hi) {
            int mid = lo + (hi - lo) / 2;
            if (lastTicket[mid] < ticket) {
                lo = mid + 1;
            } else {
                hi = mid;
            }
        }
        return lo;
    }
}

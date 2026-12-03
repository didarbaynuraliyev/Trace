class Raffle {
    private final int[] tickets;

    public Raffle(int[] tickets) {
        this.tickets = tickets;
    }

    public int holder(long ticket) {
        long seen = 0;
        for (int person = 0; person < tickets.length; person++) {
            seen += tickets[person];
            if (ticket <= seen) {
                return person;
            }
        }
        return -1;
    }
}

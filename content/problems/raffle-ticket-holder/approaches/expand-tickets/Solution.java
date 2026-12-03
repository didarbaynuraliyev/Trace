class Raffle {
    private final int[] owner;

    public Raffle(int[] tickets) {
        long total = 0;
        for (int count : tickets) {
            total += count;
        }
        owner = new int[Math.toIntExact(total)];
        int next = 0;
        for (int person = 0; person < tickets.length; person++) {
            Arrays.fill(owner, next, next + tickets[person], person);
            next += tickets[person];
        }
    }

    public int holder(long ticket) {
        return owner[(int) (ticket - 1)];
    }
}

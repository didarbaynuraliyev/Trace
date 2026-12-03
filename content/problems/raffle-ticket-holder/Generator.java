class Generator {
    private static final int PEOPLE = 200_000;
    private static final int DRAWS = 200_000;

    static List<Map<String, Object>> generate(Random rnd) {
        int[] tickets = new int[PEOPLE];
        long[] lastTicket = new long[PEOPLE];
        long total = 0;
        for (int person = 0; person < PEOPLE; person++) {
            tickets[person] = 1 + rnd.nextInt(1_000_000_000);
            total += tickets[person];
            lastTicket[person] = total;
        }
        List<String> ops = new ArrayList<>(List.of("Raffle"));
        List<List<Object>> args = new ArrayList<>();
        args.add(List.of(tickets));
        for (int draw = 0; draw < DRAWS; draw++) {
            int person = PEOPLE / 2 + rnd.nextInt(PEOPLE - PEOPLE / 2);
            long first = lastTicket[person] - tickets[person] + 1;
            ops.add("holder");
            args.add(List.of(first + (long) (rnd.nextDouble() * tickets[person])));
        }
        return List.of(Map.of("ops", ops, "args", args));
    }
}

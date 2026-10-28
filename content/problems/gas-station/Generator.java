class Generator {
    static List<Map<String, Object>> generate(Random rnd) {
        int n = 200_000;
        List<Map<String, Object>> tests = new ArrayList<>();
        tests.add(circuit(rnd, n, n - 2, 1));
        tests.add(circuit(rnd, n, n / 3, 1));
        tests.add(circuit(rnd, n, n - 1, 0));
        return tests;
    }

    static Map<String, Object> circuit(Random rnd, int n, int dip, int bonus) {
        int[] gas = new int[n];
        int[] cost = new int[n];
        for (int i = 0; i < n; i++) {
            gas[i] = 1 + rnd.nextInt(9_998);
            cost[i] = gas[i];
        }
        int after = (dip + 1) % n;
        cost[dip] = gas[dip] + 1;
        gas[after] = cost[after] + bonus;
        return Map.of("gas", gas, "cost", cost);
    }
}

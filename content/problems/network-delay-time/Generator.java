class Generator {
    static List<Map<String, Object>> generate(Random rnd) {
        int n = 20_000;
        return List.of(
                Map.of("times", build(n, n, rnd), "n", n, "k", 1),
                Map.of("times", build(n, n - 1, rnd), "n", n, "k", 1));
    }

    static int[][] build(int n, int chainEnd, Random rnd) {
        Set<Long> used = new HashSet<>();
        List<int[]> links = new ArrayList<>();
        for (int u = chainEnd - 1; u >= 1; u--) {
            add(links, used, n, new int[] {u, u + 1, 1});
            for (int j = 0; j < 9; j++) {
                add(links, used, n, extra(n, chainEnd, rnd));
            }
        }
        return links.toArray(new int[0][]);
    }

    static int[] extra(int n, int chainEnd, Random rnd) {
        int from = 1 + rnd.nextInt(n);
        if (from == 1 || rnd.nextBoolean()) {
            int gap = 2 + rnd.nextInt(49);
            int to = from + gap;
            return to > chainEnd ? null : new int[] {from, to, gap + 1 + rnd.nextInt(100 - gap)};
        }
        return new int[] {from, 1 + rnd.nextInt(from - 1), rnd.nextInt(101)};
    }

    static void add(List<int[]> links, Set<Long> used, int n, int[] link) {
        if (link != null && used.add((long) link[0] * (n + 1) + link[1])) {
            links.add(link);
        }
    }
}

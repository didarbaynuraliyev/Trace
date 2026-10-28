class Generator {
    static List<Map<String, Object>> generate(Random rnd) {
        int k = 20_000;
        int length = 10;
        int[][] lists = new int[k][length];
        for (int[] list : lists) {
            for (int j = 0; j < length; j++) list[j] = rnd.nextInt(20_001) - 10_000;
            Arrays.sort(list);
        }
        return List.of(Map.of("lists", lists));
    }
}

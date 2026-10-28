class Generator {
    static List<Map<String, Object>> generate(Random rnd) {
        List<Map<String, Object>> tests = new ArrayList<>();
        tests.add(Map.of("root", chain(100_000, true, rnd)));
        tests.add(Map.of("root", chain(100_000, false, rnd)));
        return tests;
    }

    private static TreeNode chain(int n, boolean rightward, Random rnd) {
        long value = Integer.MIN_VALUE + rnd.nextInt(1000);
        long step = (long) Integer.MAX_VALUE * 2 / n;
        TreeNode first = new TreeNode((int) value);
        TreeNode tail = first;
        for (int i = 1; i < n; i++) {
            value += 1 + rnd.nextInt((int) step - 1);
            TreeNode node = new TreeNode((int) value);
            if (rightward) {
                tail.right = node;
                tail = node;
            } else {
                node.left = first;
                first = node;
            }
        }
        return first;
    }
}

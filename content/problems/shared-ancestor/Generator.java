class Generator {
    private static final int NODES = 100_000;

    static List<Map<String, Object>> generate(Random rnd) {
        List<Map<String, Object>> tests = new ArrayList<>();
        tests.add(deepPath(rnd));
        tests.add(bushy(rnd));
        return tests;
    }

    private static Map<String, Object> deepPath(Random rnd) {
        int[] values = distinctValues(rnd, NODES);
        TreeNode root = new TreeNode(values[0]);
        TreeNode tail = root;
        TreeNode fork = root;
        for (int k = 1; k < NODES - 1; k++) {
            TreeNode next = new TreeNode(values[k]);
            if (rnd.nextBoolean()) {
                tail.left = next;
            } else {
                tail.right = next;
            }
            tail = next;
            if (k == NODES - 20) {
                fork = tail;
            }
        }
        TreeNode side = new TreeNode(values[NODES - 1]);
        if (fork.left == null) {
            fork.left = side;
        } else {
            fork.right = side;
        }
        return Map.of("root", root, "p", tail.val, "q", side.val);
    }

    private static Map<String, Object> bushy(Random rnd) {
        int[] values = distinctValues(rnd, NODES);
        List<TreeNode> nodes = new ArrayList<>();
        nodes.add(new TreeNode(values[0]));
        List<TreeNode> open = new ArrayList<>(nodes);
        for (int k = 1; k < NODES; k++) {
            int pick = rnd.nextInt(open.size());
            TreeNode parent = open.get(pick);
            TreeNode child = new TreeNode(values[k]);
            if (parent.left == null && (parent.right != null || rnd.nextBoolean())) {
                parent.left = child;
            } else {
                parent.right = child;
            }
            if (parent.left != null && parent.right != null) {
                open.set(pick, open.get(open.size() - 1));
                open.remove(open.size() - 1);
            }
            open.add(child);
            nodes.add(child);
        }
        TreeNode p = nodes.get(NODES - 1);
        TreeNode q = nodes.get(NODES / 2);
        return Map.of("root", nodes.get(0), "p", p.val, "q", q.val);
    }

    private static int[] distinctValues(Random rnd, int size) {
        List<Integer> values = new ArrayList<>();
        for (int k = 0; k < size; k++) {
            values.add(k * 20_000 - 1_000_000_000 + rnd.nextInt(20_000));
        }
        Collections.shuffle(values, rnd);
        return values.stream().mapToInt(Integer::intValue).toArray();
    }
}

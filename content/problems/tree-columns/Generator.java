class Generator {
    private static final int NODES = 100_000;

    static List<Map<String, Object>> generate(Random rnd) {
        List<Map<String, Object>> tests = new ArrayList<>();
        tests.add(Map.of("root", bushy(rnd, NODES)));
        tests.add(Map.of("root", wanderingPath(rnd, NODES)));
        return tests;
    }

    private static TreeNode bushy(Random rnd, int size) {
        TreeNode root = new TreeNode(value(rnd));
        List<TreeNode> open = new ArrayList<>(List.of(root));
        for (int k = 1; k < size; k++) {
            int pick = rnd.nextInt(open.size());
            TreeNode parent = open.get(pick);
            TreeNode child = new TreeNode(value(rnd));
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
        }
        return root;
    }

    private static TreeNode wanderingPath(Random rnd, int size) {
        TreeNode root = new TreeNode(value(rnd));
        TreeNode tail = root;
        int built = 1;
        while (built < size) {
            TreeNode next = new TreeNode(value(rnd));
            boolean goLeft = rnd.nextInt(10) < 7;
            if (goLeft) {
                tail.left = next;
            } else {
                tail.right = next;
            }
            built++;
            if (built < size && rnd.nextInt(5) == 0) {
                attachSide(tail, new TreeNode(value(rnd)));
                built++;
            }
            tail = next;
        }
        return root;
    }

    private static void attachSide(TreeNode parent, TreeNode leaf) {
        if (parent.left == null) {
            parent.left = leaf;
        } else {
            parent.right = leaf;
        }
    }

    private static int value(Random rnd) {
        return rnd.nextInt(20_001) - 10_000;
    }
}

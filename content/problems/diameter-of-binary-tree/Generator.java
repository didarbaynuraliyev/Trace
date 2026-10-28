class Generator {
    static List<Map<String, Object>> generate(Random rnd) {
        List<Map<String, Object>> tests = new ArrayList<>();
        tests.add(Map.of("root", spine(rnd, 100_000)));
        tests.add(Map.of("root", vee(rnd, 100_000)));
        return tests;
    }

    private static List<Integer> spine(Random rnd, int n) {
        Tree tree = new Tree(n, rnd);
        int node = tree.add();
        while (tree.size < n - 1) {
            boolean goLeft = rnd.nextBoolean();
            int next = tree.add();
            tree.attach(node, next, goLeft);
            if (rnd.nextInt(4) == 0) tree.attach(node, tree.add(), !goLeft);
            node = next;
        }
        return tree.levelOrder();
    }

    private static List<Integer> vee(Random rnd, int n) {
        Tree tree = new Tree(n, rnd);
        int root = tree.add();
        int left = root;
        int right = root;
        for (int k = 1; k < n; k++) {
            int next = tree.add();
            if (k % 2 == 1) {
                tree.attach(left, next, left == root || rnd.nextBoolean());
                left = next;
            } else {
                tree.attach(right, next, right != root && rnd.nextBoolean());
                right = next;
            }
        }
        return tree.levelOrder();
    }

    private static final class Tree {
        private final int[] left;
        private final int[] right;
        private final int[] val;
        private final Random rnd;
        private int size;

        Tree(int capacity, Random rnd) {
            left = new int[capacity];
            right = new int[capacity];
            val = new int[capacity];
            this.rnd = rnd;
        }

        int add() {
            val[size] = rnd.nextInt(201) - 100;
            left[size] = -1;
            right[size] = -1;
            return size++;
        }

        void attach(int parent, int child, boolean onLeft) {
            if (onLeft) left[parent] = child;
            else right[parent] = child;
        }

        List<Integer> levelOrder() {
            List<Integer> out = new ArrayList<>();
            int[] queue = new int[2 * size + 1];
            int head = 0;
            int tail = 0;
            queue[tail++] = 0;
            while (head < tail) {
                int node = queue[head++];
                out.add(node < 0 ? null : val[node]);
                if (node < 0) continue;
                queue[tail++] = left[node];
                queue[tail++] = right[node];
            }
            while (out.get(out.size() - 1) == null) out.remove(out.size() - 1);
            return out;
        }
    }
}

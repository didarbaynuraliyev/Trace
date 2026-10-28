class Solution {
    private int[] preorder;
    private Map<Integer, Integer> inorderIndex;
    private int next;

    public TreeNode buildTree(int[] preorder, int[] inorder) {
        this.preorder = preorder;
        inorderIndex = new HashMap<>();
        for (int i = 0; i < inorder.length; i++) {
            inorderIndex.put(inorder[i], i);
        }
        next = 0;
        return build(0, inorder.length - 1);
    }

    private TreeNode build(int lo, int hi) {
        if (lo > hi) {
            return null;
        }
        int rootValue = preorder[next++];
        TreeNode root = new TreeNode(rootValue);
        int mid = inorderIndex.get(rootValue);
        root.left = build(lo, mid - 1);
        root.right = build(mid + 1, hi);
        return root;
    }
}

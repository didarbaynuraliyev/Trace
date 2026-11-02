class Solution {
    private int[] preorder;
    private int[] inorder;
    private int next;

    public TreeNode buildTree(int[] preorder, int[] inorder) {
        this.preorder = preorder;
        this.inorder = inorder;
        this.next = 0;
        return build(0, inorder.length - 1);
    }

    private TreeNode build(int lo, int hi) {
        if (lo > hi) {
            return null;
        }
        int rootVal = preorder[next++];
        int mid = lo;
        while (inorder[mid] != rootVal) {
            mid++;
        }
        TreeNode root = new TreeNode(rootVal);
        root.left = build(lo, mid - 1);
        root.right = build(mid + 1, hi);
        return root;
    }
}

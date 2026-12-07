package dev.trace.problem;

import dev.trace.content.Language;
import java.util.Map;

final class SupportClassDocs {
    private static final Map<String, String> JAVA = Map.of(
            "ListNode", """
                    /*
                     * class ListNode {
                     *     int val;
                     *     ListNode next;
                     *     ListNode(int val) { this.val = val; }
                     * }
                     */
                    """,
            "TreeNode", """
                    /*
                     * class TreeNode {
                     *     int val;
                     *     TreeNode left, right;
                     *     TreeNode(int val) { this.val = val; }
                     * }
                     */
                    """,
            "RandomNode", """
                    /*
                     * class Node {
                     *     int val;
                     *     Node next, random;
                     *     Node(int val) { this.val = val; }
                     * }
                     */
                    """,
            "GraphNode", """
                    /*
                     * class Node {
                     *     int val;
                     *     List<Node> neighbors;
                     *     Node(int val) { this.val = val; this.neighbors = new ArrayList<>(); }
                     * }
                     */
                    """);
    private static final Map<String, String> PYTHON = Map.of(
            "ListNode", """
                    # class ListNode:
                    #     def __init__(self, val: int):
                    #         self.val = val
                    #         self.next: ListNode | None = None

                    """,
            "TreeNode", """
                    # class TreeNode:
                    #     def __init__(self, val: int):
                    #         self.val = val
                    #         self.left: TreeNode | None = None
                    #         self.right: TreeNode | None = None

                    """,
            "RandomNode", """
                    # class Node:
                    #     def __init__(self, val: int):
                    #         self.val = val
                    #         self.next: Node | None = None
                    #         self.random: Node | None = None

                    """,
            "GraphNode", """
                    # class Node:
                    #     def __init__(self, val: int):
                    #         self.val = val
                    #         self.neighbors: list[Node] = []

                    """);
    private static final Map<String, String> CSHARP = Map.of(
            "ListNode", """
                    /*
                     * public class ListNode {
                     *     public int val;
                     *     public ListNode next;
                     *     public ListNode(int val) { this.val = val; }
                     * }
                     */
                    """,
            "TreeNode", """
                    /*
                     * public class TreeNode {
                     *     public int val;
                     *     public TreeNode left, right;
                     *     public TreeNode(int val) { this.val = val; }
                     * }
                     */
                    """,
            "RandomNode", """
                    /*
                     * public class Node {
                     *     public int val;
                     *     public Node next, random;
                     *     public Node(int val) { this.val = val; }
                     * }
                     */
                    """,
            "GraphNode", """
                    /*
                     * public class Node {
                     *     public int val;
                     *     public IList<Node> neighbors;
                     *     public Node(int val) { this.val = val; this.neighbors = new List<Node>(); }
                     * }
                     */
                    """);
    private static final Map<String, String> TYPESCRIPT = Map.of(
            "ListNode", """
                    /*
                     * class ListNode {
                     *     val: number;
                     *     next: ListNode | null = null;
                     *     constructor(val: number) { this.val = val; }
                     * }
                     */
                    """,
            "TreeNode", """
                    /*
                     * class TreeNode {
                     *     val: number;
                     *     left: TreeNode | null = null;
                     *     right: TreeNode | null = null;
                     *     constructor(val: number) { this.val = val; }
                     * }
                     */
                    """,
            "RandomNode", """
                    /*
                     * class Node {
                     *     val: number;
                     *     next: Node | null = null;
                     *     random: Node | null = null;
                     *     constructor(val: number) { this.val = val; }
                     * }
                     */
                    """,
            "GraphNode", """
                    /*
                     * class Node {
                     *     val: number;
                     *     neighbors: Node[] = [];
                     *     constructor(val: number) { this.val = val; }
                     * }
                     */
                    """);

    private SupportClassDocs() {
    }

    static String of(String supportClass, Language language) {
        Map<String, String> docs = switch (language) {
            case JAVA -> JAVA;
            case PYTHON -> PYTHON;
            case CSHARP -> CSHARP;
            case TYPESCRIPT -> TYPESCRIPT;
        };
        return docs.getOrDefault(supportClass, "");
    }
}

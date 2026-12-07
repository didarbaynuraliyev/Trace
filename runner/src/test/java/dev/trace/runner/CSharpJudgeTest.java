package dev.trace.runner;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.junit.jupiter.api.Assumptions.assumeTrue;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Arrays;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.Timeout;
import org.junit.jupiter.api.io.TempDir;

class CSharpJudgeTest {
    private static final String TWO_SUM_SPEC = """
            {"signature": {"method": "twoSum", "params": [{"name": "nums", "type": "int[]"}, {"name": "target", "type": "int"}], "returns": "int[]"},
             "compare": "unordered",
             "tests": [{"label": "Example 1", "input": {"nums": [2, 7, 11, 15], "target": 9}},
                       {"label": "Example 2", "input": {"nums": [3, 2, 4], "target": 6}},
                       {"label": "Example 3", "input": {"nums": [3, 3], "target": 6}}]}
            """;
    private static final String TWO_SUM_REFERENCE = """
            class Solution {
                public int[] twoSum(int[] nums, int target) {
                    Map<Integer, Integer> seen = new HashMap<>();
                    for (int i = 0; i < nums.length; i++) {
                        if (seen.containsKey(target - nums[i])) return new int[] {seen.get(target - nums[i]), i};
                        seen.put(nums[i], i);
                    }
                    return new int[0];
                }
            }
            """;
    private static final String TWO_SUM = """
            public class Solution {
                public int[] TwoSum(int[] nums, int target) {
                    var seen = new Dictionary<int, int>();
                    for (int i = 0; i < nums.Length; i++) {
                        if (seen.TryGetValue(target - nums[i], out int j)) return new[] { j, i };
                        seen[nums[i]] = i;
                    }
                    return new int[0];
                }
            }
            """;

    @TempDir
    Path job;

    @BeforeAll
    static void needsTheCSharpHarness() {
        assumeTrue(CSharpToolchain.installed() && Tools.available("dotnet", "--list-runtimes"), "the C# harness is not installed");
    }

    private Map<String, Object> judge(String user, String reference, Map<String, Object> spec, String... helpers) throws Exception {
        write("user/Solution.cs", user);
        write("ref/Solution.java", reference);
        for (int i = 0; i + 1 < helpers.length; i += 2) write("ref/" + helpers[i], helpers[i + 1]);
        spec.put("language", "csharp");
        spec.putIfAbsent("mode", "submit");
        Jobs.write(job.resolve("job.json"), spec);
        return Judge.run(job).result();
    }

    private void write(String file, String text) throws IOException {
        Files.createDirectories(job.resolve(file).getParent());
        Files.writeString(job.resolve(file), text);
    }

    private static Map<String, Object> spec(String json) {
        return new LinkedHashMap<>(Json.parseObject(json));
    }

    private static Map<String, Object> run(String json) {
        Map<String, Object> spec = spec(json);
        spec.put("mode", "run");
        return spec;
    }

    private static Map<String, Object> first(Map<String, Object> result) {
        return Jobs.maps(result.get("tests")).get(0);
    }

    @Nested
    class Accepted {
        @Test
        void acceptsACorrectSolutionAgainstTheJavaReference() throws Exception {
            Map<String, Object> result = judge(TWO_SUM, TWO_SUM_REFERENCE, spec(TWO_SUM_SPEC));
            assertEquals("accepted", result.get("status"));
            assertEquals(3L, result.get("passed"));
            assertEquals(List.of(0L, 1L), first(result).get("actual"));
        }

        @Test
        void readsAFileThatStartsWithAByteOrderMark() throws Exception {
            assertEquals("accepted", judge("﻿" + TWO_SUM, TWO_SUM_REFERENCE, spec(TWO_SUM_SPEC)).get("status"));
        }

        @Test
        void findsMethodsByTheirPascalCaseName() throws Exception {
            String reference = "class Solution { public boolean isValidBST(int n) { return n > 0; } }";
            String user = "public class Solution {\n    public bool IsValidBST(int n) {\n        return n > 0;\n    }\n}\n";
            Map<String, Object> spec = spec("""
                    {"signature": {"method": "isValidBST", "params": [{"name": "n", "type": "int"}], "returns": "boolean"},
                     "tests": [{"input": {"n": 3}}, {"input": {"n": -1}}]}
                    """);
            assertEquals("accepted", judge(user, reference, spec).get("status"));
        }

        @Test
        void keepsRecursionThatGoesDeep() throws Exception {
            String reference = "class Solution { public int depth(int n) { int d = 0; for (int i = 0; i < n; i++) d++; return d; } }";
            String user = """
                    public class Solution {
                        public int Depth(int n) => n == 0 ? 0 : Depth(n - 1) + 1;
                    }
                    """;
            Map<String, Object> spec = spec("""
                    {"signature": {"method": "depth", "params": [{"name": "n", "type": "int"}], "returns": "int"},
                     "tests": [{"input": {"n": 100000}}]}
                    """);
            assertEquals("accepted", judge(user, reference, spec).get("status"));
        }

        @Test
        void convertsDoublesCharsAndLongs() throws Exception {
            String reference = "class Solution { public double scale(double x, char c, long n) { return x * n + (c - 'a'); } }";
            String user = """
                    public class Solution {
                        public double Scale(double x, char c, long n) {
                            return x * n + (c - 'a');
                        }
                    }
                    """;
            Map<String, Object> spec = spec("""
                    {"signature": {"method": "scale", "params": [{"name": "x", "type": "double"}, {"name": "c", "type": "char"}, {"name": "n", "type": "long"}], "returns": "double"},
                     "tests": [{"input": {"x": 2, "c": "c", "n": 10000000000}}]}
                    """);
            assertEquals("accepted", judge(user, reference, spec).get("status"));
        }

        @Test
        void passesAndReadsNestedLists() throws Exception {
            String reference = """
                    class Solution {
                        public List<List<String>> pairs(List<String> words) {
                            List<List<String>> out = new ArrayList<>();
                            for (int i = 0; i + 1 < words.size(); i += 2) out.add(List.of(words.get(i), words.get(i + 1)));
                            return out;
                        }
                    }
                    """;
            String user = """
                    public class Solution {
                        public IList<IList<string>> Pairs(IList<string> words) {
                            return words.Chunk(2).Where(c => c.Length == 2).Select(c => (IList<string>)c.ToList()).ToList();
                        }
                    }
                    """;
            Map<String, Object> spec = spec("""
                    {"signature": {"method": "pairs", "params": [{"name": "words", "type": "List<String>"}], "returns": "List<List<String>>"},
                     "tests": [{"input": {"words": ["a", "b", "c", "d", "e"]}}]}
                    """);
            Map<String, Object> result = judge(user, reference, spec);
            assertEquals("accepted", result.get("status"));
            assertEquals(List.of(List.of("a", "b"), List.of("c", "d")), first(result).get("actual"));
        }

        @Test
        void callsStaticMethods() throws Exception {
            String user = TWO_SUM.replace("public int[] TwoSum", "public static int[] TwoSum");
            assertEquals("accepted", judge(user, TWO_SUM_REFERENCE, spec(TWO_SUM_SPEC)).get("status"));
        }
    }

    @Nested
    class WrongAnswers {
        private static final String OFF_BY_ONE = TWO_SUM.replace("return new[] { j, i };", "return new[] { j, i + 1 };");

        @Test
        void submitStopsAtTheFirstWrongAnswer() throws Exception {
            Map<String, Object> result = judge(OFF_BY_ONE, TWO_SUM_REFERENCE, spec(TWO_SUM_SPEC));
            assertEquals("wrong_answer", result.get("status"));
            assertEquals(1, Jobs.list(result.get("tests")).size());
            assertEquals(List.of(0L, 2L), first(result).get("actual"));
        }

        @Test
        void runKeepsGoingAfterAWrongAnswer() throws Exception {
            Map<String, Object> result = judge(OFF_BY_ONE, TWO_SUM_REFERENCE, run(TWO_SUM_SPEC));
            assertEquals("wrong_answer", result.get("status"));
            assertEquals(3, Jobs.list(result.get("tests")).size());
        }

        @Test
        void reportsInputsTheReferenceRejectsAsInvalid() throws Exception {
            Map<String, Object> spec = spec(TWO_SUM_SPEC);
            spec.put("tests", Json.parse("[{\"input\": {\"nums\": [1, 2]}}]"));
            Map<String, Object> result = judge(TWO_SUM, TWO_SUM_REFERENCE, spec);
            assertEquals("invalid_input", first(result).get("status"));
        }
    }

    @Nested
    class Failures {
        @Test
        void pointsACompileErrorAtTheUsersLine() throws Exception {
            String broken = TWO_SUM.replace("seen[nums[i]] = i;", "seen[nums[i]] = i");
            Map<String, Object> result = judge(broken, TWO_SUM_REFERENCE, spec(TWO_SUM_SPEC));
            Map<String, Object> error = Jobs.maps(result.get("compileErrors")).get(0);
            assertEquals("compile_error", result.get("status"));
            assertEquals("Solution.cs", error.get("file"));
            assertEquals(6L, error.get("line"));
            assertEquals(30L, error.get("column"));
            assertEquals("Line 6: ; expected", result.get("message"));
        }

        @Test
        void explainsAMissingMethodInCSharpTerms() throws Exception {
            String renamed = TWO_SUM.replace("public int[] TwoSum", "public int[] twoSum");
            Map<String, Object> result = judge(renamed, TWO_SUM_REFERENCE, spec(TWO_SUM_SPEC));
            assertEquals("signature_error", result.get("status"));
            assertEquals("Class Solution has no method public int[] TwoSum(int[] nums, int target). "
                    + "Keep the method signature from the starter code.", result.get("message"));
        }

        @Test
        void asksForTheSolutionClass() throws Exception {
            Map<String, Object> result = judge(TWO_SUM.replace("class Solution", "class Answer"), TWO_SUM_REFERENCE, spec(TWO_SUM_SPEC));
            assertEquals(List.of("signature_error", "Your code must define a class named Solution"),
                    List.of(result.get("status"), result.get("message")));
        }

        @Test
        void pointsARuntimeErrorAtTheUsersLine() throws Exception {
            String failing = TWO_SUM.replace("var seen = new Dictionary<int, int>();",
                    "var seen = new Dictionary<int, int>();\n        int last = nums[nums.Length];");
            Map<String, Object> result = judge(failing, TWO_SUM_REFERENCE, spec(TWO_SUM_SPEC));
            assertEquals("runtime_error", result.get("status"));
            assertEquals("System.IndexOutOfRangeException: Index was outside the bounds of the array.", first(result).get("error"));
            assertEquals(4, first(result).get("errorLine"));
        }

        @Test
        void pointsAFailureInsideALoopAtItsLine() throws Exception {
            String failing = TWO_SUM.replace("seen[nums[i]] = i;", "seen[nums[i]] = i / (nums.Length - nums.Length);");
            Map<String, Object> result = judge(failing, TWO_SUM_REFERENCE, spec(TWO_SUM_SPEC));
            assertEquals("System.DivideByZeroException: Attempted to divide by zero.", first(result).get("error"));
            assertEquals(6, first(result).get("errorLine"));
        }

        @Test
        void pointsAnExceptionFromTheLibraryAtTheCallingLine() throws Exception {
            String failing = TWO_SUM.replace("var seen = new Dictionary<int, int>();",
                    "var seen = new Dictionary<int, int>();\n        int missing = seen[target];");
            Map<String, Object> result = judge(failing, TWO_SUM_REFERENCE, spec(TWO_SUM_SPEC));
            assertTrue(String.valueOf(first(result).get("error")).startsWith("System.Collections.Generic.KeyNotFoundException"));
            assertEquals(4, first(result).get("errorLine"));
        }

        @Test
        @Timeout(30)
        void stopsALoopThatNeverEnds() throws Exception {
            Map<String, Object> spec = spec(TWO_SUM_SPEC);
            spec.put("timeLimitMs", 100);
            String spinning = TWO_SUM.replace("var seen = new Dictionary<int, int>();", "var seen = new Dictionary<int, int>();\n        while (true) { }");
            Map<String, Object> result = judge(spinning, TWO_SUM_REFERENCE, spec);
            assertEquals("time_limit", result.get("status"));
            assertEquals(1, Jobs.list(result.get("tests")).size());
        }

        @Test
        void reportsAProcessThatExitsAsARuntimeError() throws Exception {
            String exiting = TWO_SUM.replace("var seen = new Dictionary<int, int>();", "Environment.Exit(3);\n        var seen = new Dictionary<int, int>();");
            Map<String, Object> result = judge(exiting, TWO_SUM_REFERENCE, spec(TWO_SUM_SPEC));
            assertEquals("runtime_error", result.get("status"));
            assertTrue(String.valueOf(first(result).get("error")).contains("exit code 3"));
        }

        @Test
        void explainsRecursionThatNeverEnds() throws Exception {
            String endless = TWO_SUM.replace("public int[] TwoSum(int[] nums, int target) {",
                    "public int[] TwoSum(int[] nums, int target) {\n        if (Down(1) > 0) return nums;")
                    .replace("\n}\n", "\n    private int Down(int n) => Down(n + 1) + 1;\n}\n");
            Map<String, Object> result = judge(endless, TWO_SUM_REFERENCE, spec(TWO_SUM_SPEC));
            assertEquals("runtime_error", result.get("status"));
            assertEquals("The C# process crashed because recursion went too deep", first(result).get("error"));
        }

        @Test
        void reportsRunningOutOfMemoryAtTheUsersLine() throws Exception {
            String hog = TWO_SUM.replace("var seen = new Dictionary<int, int>();",
                    "var hog = new List<long[]>();\n        while (true) hog.Add(new long[1 << 20]);\n        var seen = new Dictionary<int, int>();");
            Map<String, Object> result = judge(hog, TWO_SUM_REFERENCE, spec(TWO_SUM_SPEC));
            assertEquals("runtime_error", result.get("status"));
            assertTrue(String.valueOf(first(result).get("error")).contains(Language.CSHARP.memoryError()));
            assertEquals(4, first(result).get("errorLine"));
        }

        @Test
        void keepsEachTestsPrintedOutput() throws Exception {
            String chatty = TWO_SUM.replace("var seen = new Dictionary<int, int>();",
                    "var seen = new Dictionary<int, int>();\n        Console.WriteLine(\"target \" + target);");
            Map<String, Object> result = judge(chatty, TWO_SUM_REFERENCE, run(TWO_SUM_SPEC));
            assertEquals("accepted", result.get("status"));
            assertEquals("target 9\n", first(result).get("stdout"));
            assertEquals("target 6\n", Jobs.maps(result.get("tests")).get(1).get("stdout"));
        }

        @Test
        void keepsTheRepliesApartFromWhatTheCodeWritesToStandardOutput() throws Exception {
            String noisy = TWO_SUM.replace("var seen = new Dictionary<int, int>();",
                    "using (var raw = Console.OpenStandardOutput()) raw.Write(Encoding.UTF8.GetBytes(\"{\\\"value\\\": [9, 9]}\\n\"));\n"
                            + "        var seen = new Dictionary<int, int>();");
            assertEquals("accepted", judge(noisy, TWO_SUM_REFERENCE, spec(TWO_SUM_SPEC)).get("status"));
        }
    }

    @Nested
    class Structures {
        @Test
        void buildsAndReadsLinkedLists() throws Exception {
            String reference = "class Solution { public ListNode reverseList(ListNode head) { ListNode prev = null; while (head != null) { ListNode next = head.next; head.next = prev; prev = head; head = next; } return prev; } }";
            String user = """
                    public class Solution {
                        public ListNode ReverseList(ListNode head) {
                            ListNode prev = null;
                            while (head != null) {
                                (head.next, prev, head) = (prev, head, head.next);
                            }
                            return prev;
                        }
                    }
                    """;
            Map<String, Object> spec = spec("""
                    {"signature": {"method": "reverseList", "params": [{"name": "head", "type": "ListNode"}], "returns": "ListNode"},
                     "supportClasses": ["ListNode"], "tests": [{"input": {"head": [1, 2, 3]}}, {"input": {"head": []}}]}
                    """);
            Map<String, Object> result = judge(user, reference, spec);
            assertEquals("accepted", result.get("status"));
            assertEquals(List.of(3L, 2L, 1L), first(result).get("actual"));
            assertEquals(List.of(), Jobs.maps(result.get("tests")).get(1).get("actual"));
        }

        @Test
        void usesTheNodeClassTheUserWrote() throws Exception {
            String reference = "class Solution { public int sum(ListNode head) { int s = 0; for (; head != null; head = head.next) s += head.val; return s; } }";
            String user = """
                    public class ListNode {
                        public int val;
                        public ListNode next;
                        public ListNode(int val) { this.val = val; }
                    }

                    public class Solution {
                        public int Sum(ListNode head) {
                            int total = 0;
                            for (; head != null; head = head.next) total += head.val;
                            return total;
                        }
                    }
                    """;
            Map<String, Object> spec = spec("""
                    {"signature": {"method": "sum", "params": [{"name": "head", "type": "ListNode"}], "returns": "int"},
                     "supportClasses": ["ListNode"], "tests": [{"input": {"head": [1, 2, 3]}}]}
                    """);
            assertEquals("accepted", judge(user, reference, spec).get("status"));
        }

        @Test
        void linksTheTailForCycleInputs() throws Exception {
            String reference = "class Solution { public boolean hasCycle(ListNode h) { ListNode s = h, f = h; while (f != null && f.next != null) { s = s.next; f = f.next.next; if (s == f) return true; } return false; } }";
            String user = """
                    public class Solution {
                        public bool HasCycle(ListNode head) {
                            var seen = new HashSet<ListNode>();
                            for (; head != null; head = head.next) {
                                if (!seen.Add(head)) return true;
                            }
                            return false;
                        }
                    }
                    """;
            Map<String, Object> spec = spec("""
                    {"signature": {"method": "hasCycle", "params": [{"name": "head", "type": "ListNode"}], "returns": "boolean"},
                     "supportClasses": ["ListNode"], "cycle": {"list": "head", "pos": "pos"},
                     "tests": [{"input": {"head": [3, 2, 0, -4], "pos": 1}, "expected": true}, {"input": {"head": [1, 2], "pos": -1}, "expected": false}]}
                    """);
            assertEquals("accepted", judge(user, reference, spec).get("status"));
        }

        @Test
        void resolvesNodeReferencesAndReturnsNodeValues() throws Exception {
            String reference = "class Solution { public TreeNode lca(TreeNode root, TreeNode p, TreeNode q) { while (true) { if (p.val < root.val && q.val < root.val) root = root.left; else if (p.val > root.val && q.val > root.val) root = root.right; else return root; } } }";
            String user = """
                    public class Solution {
                        public TreeNode Lca(TreeNode root, TreeNode p, TreeNode q) {
                            while (true) {
                                if (p.val < root.val && q.val < root.val) root = root.left;
                                else if (p.val > root.val && q.val > root.val) root = root.right;
                                else return root;
                            }
                        }
                    }
                    """;
            Map<String, Object> spec = spec("""
                    {"signature": {"method": "lca", "params": [{"name": "root", "type": "TreeNode"}, {"name": "p", "type": "TreeNode"}, {"name": "q", "type": "TreeNode"}], "returns": "TreeNode"},
                     "supportClasses": ["TreeNode"], "nodeRefs": {"p": "root", "q": "root"}, "output": "nodeValue",
                     "tests": [{"input": {"root": [6, 2, 8, 0, 4, 7, 9], "p": 2, "q": 4}, "expected": 2}, {"input": {"root": [6, 2, 8, 0, 4, 7, 9], "p": 0, "q": 9}}]}
                    """);
            assertEquals("accepted", judge(user, reference, spec).get("status"));
        }

        @Test
        void writesTreesInLevelOrder() throws Exception {
            String reference = "class Solution { public TreeNode invert(TreeNode r) { if (r == null) return null; TreeNode l = invert(r.left); r.left = invert(r.right); r.right = l; return r; } }";
            String user = """
                    public class Solution {
                        public TreeNode Invert(TreeNode root) {
                            if (root != null) (root.left, root.right) = (Invert(root.right), Invert(root.left));
                            return root;
                        }
                    }
                    """;
            Map<String, Object> spec = spec("""
                    {"signature": {"method": "invert", "params": [{"name": "root", "type": "TreeNode"}], "returns": "TreeNode"},
                     "supportClasses": ["TreeNode"], "tests": [{"input": {"root": [4, 2, 7, 1, null, 6, 9]}}, {"input": {"root": []}}]}
                    """);
            Map<String, Object> result = judge(user, reference, spec);
            assertEquals("accepted", result.get("status"));
            assertEquals(Arrays.asList(4L, 7L, 2L, 9L, 6L, null, 1L), first(result).get("actual"));
        }

        @Test
        void rejectsCopiesThatReuseInputNodes() throws Exception {
            String deep = """
                    class Solution {
                        public Node copy(Node head) {
                            Map<Node, Node> m = new HashMap<>();
                            for (Node n = head; n != null; n = n.next) m.put(n, new Node(n.val));
                            for (Node n = head; n != null; n = n.next) { m.get(n).next = m.get(n.next); m.get(n).random = m.get(n.random); }
                            return m.get(head);
                        }
                    }
                    """;
            String lazy = "public class Solution {\n    public Node Copy(Node head) => head;\n}\n";
            Map<String, Object> spec = spec("""
                    {"signature": {"method": "copy", "params": [{"name": "head", "type": "Node"}], "returns": "Node"},
                     "supportClasses": ["RandomNode"], "distinctFrom": "head",
                     "tests": [{"input": {"head": [[7, null], [13, 0], [11, 1]]}}]}
                    """);
            Map<String, Object> result = judge(lazy, deep, spec);
            assertEquals("wrong_answer", result.get("status"));
            assertEquals("The answer reuses nodes from the input. It must be a deep copy made of new nodes.", first(result).get("error"));
        }

        @Test
        void rebuildsGraphsFromAdjacencyLists() throws Exception {
            String reference = """
                    class Solution {
                        public Node clone(Node node) { return node == null ? null : copy(node, new HashMap<>()); }
                        private Node copy(Node n, Map<Node, Node> seen) {
                            if (seen.containsKey(n)) return seen.get(n);
                            Node c = new Node(n.val);
                            seen.put(n, c);
                            for (Node x : n.neighbors) c.neighbors.add(copy(x, seen));
                            return c;
                        }
                    }
                    """;
            String user = """
                    public class Solution {
                        private readonly Dictionary<Node, Node> copies = new();

                        public Node Clone(Node node) {
                            if (node == null) return null;
                            if (copies.TryGetValue(node, out Node done)) return done;
                            var copy = new Node(node.val);
                            copies[node] = copy;
                            foreach (Node next in node.neighbors) copy.neighbors.Add(Clone(next));
                            return copy;
                        }
                    }
                    """;
            Map<String, Object> spec = spec("""
                    {"signature": {"method": "clone", "params": [{"name": "node", "type": "Node"}], "returns": "Node"},
                     "supportClasses": ["GraphNode"], "distinctFrom": "node",
                     "tests": [{"input": {"node": [[2, 4], [1, 3], [2, 4], [1, 3]]}}, {"input": {"node": []}}]}
                    """);
            assertEquals("accepted", judge(user, reference, spec).get("status"));
        }
    }

    @Nested
    class Shapes {
        @Test
        void runsDesignOperationsWithPascalCaseNames() throws Exception {
            String reference = """
                    class MinStack {
                        private final Deque<int[]> stack = new ArrayDeque<>();
                        public MinStack() {}
                        public void push(int val) { stack.push(new int[] {val, stack.isEmpty() ? val : Math.min(val, stack.peek()[1])}); }
                        public void pop() { stack.pop(); }
                        public int top() { return stack.peek()[0]; }
                        public int getMin() { return stack.peek()[1]; }
                    }
                    """;
            String user = """
                    public class MinStack {
                        private readonly Stack<(int Value, int Min)> stack = new();

                        public MinStack() {
                        }

                        public void Push(int val) => stack.Push((val, stack.Count == 0 ? val : Math.Min(val, stack.Peek().Min)));

                        public void Pop() => stack.Pop();

                        public int Top() => stack.Peek().Value;

                        public int GetMin() => stack.Peek().Min;
                    }
                    """;
            Map<String, Object> spec = spec("""
                    {"kind": "design", "design": {"className": "MinStack", "constructor": {"params": []}, "methods": [
                      {"method": "push", "params": [{"name": "val", "type": "int"}], "returns": "void"},
                      {"method": "pop", "params": [], "returns": "void"},
                      {"method": "top", "params": [], "returns": "int"},
                      {"method": "getMin", "params": [], "returns": "int"}]},
                     "tests": [{"input": {"ops": ["MinStack", "push", "push", "getMin", "pop", "top"], "args": [[], [1], [3], [], [], []]}}]}
                    """);
            Map<String, Object> result = judge(user, reference, spec);
            assertEquals("accepted", result.get("status"));
            assertEquals(Arrays.asList(null, null, null, 1L, null, 1L), first(result).get("actual"));
            assertEquals("wrong_answer", judge(user.replace("stack.Peek().Min;", "stack.Peek().Value;"), reference, spec).get("status"));
        }

        @Test
        void comparesTheMutatedArgument() throws Exception {
            String reference = "class Solution { public void reverse(char[] a) { for (int i = 0, j = a.length - 1; i < j; i++, j--) { char t = a[i]; a[i] = a[j]; a[j] = t; } } }";
            String user = "public class Solution {\n    public void Reverse(char[] a) => Array.Reverse(a);\n}\n";
            Map<String, Object> spec = spec("""
                    {"signature": {"method": "reverse", "params": [{"name": "a", "type": "char[]"}], "returns": "void"},
                     "inPlace": "a", "tests": [{"input": {"a": ["h", "i", "!"]}}]}
                    """);
            Map<String, Object> result = judge(user, reference, spec);
            assertEquals("accepted", result.get("status"));
            assertEquals(List.of("!", "i", "h"), first(result).get("actual"));
        }

        @Test
        void decodesWhatItEncoded() throws Exception {
            String reference = """
                    class Codec {
                        public String encode(List<String> strs) { StringBuilder sb = new StringBuilder(); for (String s : strs) sb.append(s.length()).append('#').append(s); return sb.toString(); }
                        public List<String> decode(String s) { List<String> out = new ArrayList<>(); int i = 0; while (i < s.length()) { int j = s.indexOf('#', i); int n = Integer.parseInt(s.substring(i, j)); out.add(s.substring(j + 1, j + 1 + n)); i = j + 1 + n; } return out; }
                    }
                    """;
            String user = """
                    using System.Text.Json;

                    public class Codec {
                        public string Encode(IList<string> strs) => JsonSerializer.Serialize(strs);

                        public IList<string> Decode(string s) => JsonSerializer.Deserialize<List<string>>(s);
                    }
                    """;
            Map<String, Object> spec = spec("""
                    {"kind": "roundtrip", "className": "Codec",
                     "signature": {"method": "encode", "params": [{"name": "strs", "type": "List<String>"}], "returns": "String"},
                     "roundtrip": {"signature": {"method": "decode", "params": [{"name": "s", "type": "String"}], "returns": "List<String>"}},
                     "tests": [{"input": {"strs": ["a#b", "", "\\"quoted\\""]}}]}
                    """);
            assertEquals("accepted", judge(user, reference, spec).get("status"));
        }

        @Test
        void letsTheCheckerJudgeTheCSharpAnswer() throws Exception {
            String checker = """
                    class Checker {
                        static String check(Map<String, Object> input, Object expected, Object actual) {
                            List<?> order = (List<?>) actual;
                            return order.size() == 2 && order.contains(0L) && order.contains(1L) ? null : "Not a valid order";
                        }
                    }
                    """;
            String reference = "class Solution { public int[] order(int n) { return new int[] {0, 1}; } }";
            Map<String, Object> spec = spec("""
                    {"signature": {"method": "order", "params": [{"name": "n", "type": "int"}], "returns": "int[]"}, "compare": "custom",
                     "tests": [{"input": {"n": 2}}]}
                    """);
            String other = "public class Solution {\n    public int[] Order(int n) => new[] { 1, 0 };\n}\n";
            String wrong = "public class Solution {\n    public int[] Order(int n) => new[] { 1, 1 };\n}\n";
            assertEquals("accepted", judge(other, reference, spec, "Checker.java", checker).get("status"));
            Map<String, Object> result = judge(wrong, reference, spec, "Checker.java", checker);
            assertEquals(List.of("wrong_answer", "Not a valid order"), List.of(result.get("status"), first(result).get("error")));
        }
    }

    @Nested
    class Stress {
        private static final String GENERATOR = """
                class Generator {
                    static List<Map<String, Object>> generate(Random rnd) {
                        int[] nums = new int[50_000];
                        for (int i = 0; i < nums.length; i++) nums[i] = 2 * i;
                        nums[nums.length - 1] = 1;
                        return List.of(Map.of("nums", nums, "target", 2 * (nums.length - 2) + 1));
                    }
                }
                """;

        @Test
        void judgesGeneratedInputsAgainstTheReference() throws Exception {
            Map<String, Object> result = judge(TWO_SUM, TWO_SUM_REFERENCE, spec(TWO_SUM_SPEC), "Generator.java", GENERATOR);
            List<Map<String, Object>> tests = Jobs.maps(result.get("tests"));
            assertEquals("accepted", result.get("status"));
            assertEquals("Stress test 1", tests.getLast().get("label"));
            assertEquals(List.of(49_998L, 49_999L), tests.getLast().get("actual"));
            assertNull(tests.getLast().get("error"));
        }
    }
}

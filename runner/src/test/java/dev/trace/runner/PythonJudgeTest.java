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

class PythonJudgeTest {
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
            class Solution:
                def two_sum(self, nums: list[int], target: int) -> list[int]:
                    seen = {}
                    for i, num in enumerate(nums):
                        if target - num in seen:
                            return [seen[target - num], i]
                        seen[num] = i
                    return []
            """;

    @TempDir
    Path job;

    @BeforeAll
    static void needsPython() {
        assumeTrue(Tools.available("python3", "--version"), "python3 is not on the PATH");
    }

    private Map<String, Object> judge(String user, String reference, Map<String, Object> spec, String... helpers) throws Exception {
        write("user/solution.py", user);
        write("ref/Solution.java", reference);
        for (int i = 0; i + 1 < helpers.length; i += 2) write("ref/" + helpers[i], helpers[i + 1]);
        spec.put("language", "python");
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
            assertEquals("accepted", judge("\uFEFF" + TWO_SUM, TWO_SUM_REFERENCE, spec(TWO_SUM_SPEC)).get("status"));
        }

        @Test
        void findsMethodsByTheirSnakeCaseName() throws Exception {
            String reference = "class Solution { public boolean isValidBST(int n) { return n > 0; } }";
            String user = "class Solution:\n    def is_valid_bst(self, n: int) -> bool:\n        return n > 0\n";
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
                    import functools

                    class Solution:
                        def depth(self, n: int) -> int:
                            @functools.cache
                            def down(k):
                                return 0 if k == 0 else down(k - 1) + 1
                            return down(n)
                    """;
            Map<String, Object> spec = spec("""
                    {"signature": {"method": "depth", "params": [{"name": "n", "type": "int"}], "returns": "int"},
                     "tests": [{"input": {"n": 100000}}]}
                    """);
            assertEquals("accepted", judge(user, reference, spec).get("status"));
        }

        @Test
        void convertsDoublesAndChars() throws Exception {
            String reference = "class Solution { public double scale(double x, char c, long n) { return x * n + (c - 'a'); } }";
            String user = """
                    class Solution:
                        def scale(self, x: float, c: str, n: int) -> float:
                            assert isinstance(x, float)
                            return x * n + (ord(c) - ord("a"))
                    """;
            Map<String, Object> spec = spec("""
                    {"signature": {"method": "scale", "params": [{"name": "x", "type": "double"}, {"name": "c", "type": "char"}, {"name": "n", "type": "long"}], "returns": "double"},
                     "tests": [{"input": {"x": 2, "c": "c", "n": 10000000000}}]}
                    """);
            assertEquals("accepted", judge(user, reference, spec).get("status"));
        }
    }

    @Nested
    class WrongAnswers {
        private static final String OFF_BY_ONE = TWO_SUM.replace("return [seen[target - num], i]", "return [seen[target - num], i + 1]");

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
        void pointsASyntaxErrorAtTheUsersLine() throws Exception {
            String broken = TWO_SUM.replace("for i, num in enumerate(nums):", "for i, num in enumerate(nums)");
            Map<String, Object> result = judge(broken, TWO_SUM_REFERENCE, spec(TWO_SUM_SPEC));
            Map<String, Object> error = Jobs.maps(result.get("compileErrors")).get(0);
            assertEquals("compile_error", result.get("status"));
            assertEquals("solution.py", error.get("file"));
            assertEquals(4L, error.get("line"));
            assertTrue(String.valueOf(result.get("message")).startsWith("Line 4: "));
        }

        @Test
        void treatsAnErrorWhileLoadingAsACompileError() throws Exception {
            String broken = "import collections\n\nmissing_name + 1\n" + TWO_SUM;
            Map<String, Object> result = judge(broken, TWO_SUM_REFERENCE, spec(TWO_SUM_SPEC));
            Map<String, Object> error = Jobs.maps(result.get("compileErrors")).get(0);
            assertEquals("compile_error", result.get("status"));
            assertEquals(3L, error.get("line"));
            assertEquals("NameError: name 'missing_name' is not defined", error.get("message"));
        }

        @Test
        void explainsAMissingMethodInPythonTerms() throws Exception {
            String renamed = TWO_SUM.replace("def two_sum", "def twoSum");
            Map<String, Object> result = judge(renamed, TWO_SUM_REFERENCE, spec(TWO_SUM_SPEC));
            assertEquals("signature_error", result.get("status"));
            assertEquals("Class Solution has no method two_sum(self, nums: list[int], target: int) -> list[int]. "
                    + "Keep the method signature from the starter code.", result.get("message"));
        }

        @Test
        void asksForTheSolutionClass() throws Exception {
            Map<String, Object> result = judge("def two_sum(nums, target):\n    return []\n", TWO_SUM_REFERENCE, spec(TWO_SUM_SPEC));
            assertEquals(List.of("signature_error", "Your code must define a class named Solution"),
                    List.of(result.get("status"), result.get("message")));
        }

        @Test
        void pointsARuntimeErrorAtTheUsersLine() throws Exception {
            String failing = TWO_SUM.replace("seen = {}", "seen = {}\n        nums[len(nums)]");
            Map<String, Object> result = judge(failing, TWO_SUM_REFERENCE, spec(TWO_SUM_SPEC));
            assertEquals("runtime_error", result.get("status"));
            assertEquals("IndexError: list index out of range", first(result).get("error"));
            assertEquals(4, first(result).get("errorLine"));
        }

        @Test
        @Timeout(30)
        void stopsALoopThatNeverEnds() throws Exception {
            Map<String, Object> spec = spec(TWO_SUM_SPEC);
            spec.put("timeLimitMs", 100);
            Map<String, Object> result = judge(TWO_SUM.replace("seen = {}", "seen = {}\n        while True: pass"), TWO_SUM_REFERENCE, spec);
            assertEquals("time_limit", result.get("status"));
            assertEquals(1, Jobs.list(result.get("tests")).size());
        }

        @Test
        @Timeout(30)
        void stopsACallThatNeverGivesControlBack() throws Exception {
            Map<String, Object> spec = spec(TWO_SUM_SPEC);
            spec.put("timeLimitMs", 100);
            String stuck = TWO_SUM.replace("seen = {}", "seen = {}\n        sum(range(10 ** 15))");
            assertEquals("time_limit", judge(stuck, TWO_SUM_REFERENCE, spec).get("status"));
        }

        @Test
        void reportsAProcessThatExitsAsARuntimeError() throws Exception {
            String exiting = "import os\n" + TWO_SUM.replace("seen = {}", "os._exit(3)");
            Map<String, Object> result = judge(exiting, TWO_SUM_REFERENCE, spec(TWO_SUM_SPEC));
            assertEquals("runtime_error", result.get("status"));
            assertTrue(String.valueOf(first(result).get("error")).contains("exit code 3"));
        }

        @Test
        void keepsEachTestsPrintedOutput() throws Exception {
            String chatty = TWO_SUM.replace("seen = {}", "seen = {}\n        print('target', target)");
            Map<String, Object> result = judge(chatty, TWO_SUM_REFERENCE, run(TWO_SUM_SPEC));
            assertEquals("target 9\n", first(result).get("stdout"));
            assertEquals("target 6\n", Jobs.maps(result.get("tests")).get(1).get("stdout"));
        }
    }

    @Nested
    class Structures {
        @Test
        void buildsAndReadsLinkedLists() throws Exception {
            String reference = "class Solution { public ListNode reverseList(ListNode head) { ListNode prev = null; while (head != null) { ListNode next = head.next; head.next = prev; prev = head; head = next; } return prev; } }";
            String user = """
                    class Solution:
                        def reverse_list(self, head: ListNode | None) -> ListNode | None:
                            prev = None
                            while head:
                                head.next, prev, head = prev, head, head.next
                            return prev
                    """;
            Map<String, Object> spec = spec("""
                    {"signature": {"method": "reverseList", "params": [{"name": "head", "type": "ListNode"}], "returns": "ListNode"},
                     "supportClasses": ["ListNode"], "tests": [{"input": {"head": [1, 2, 3]}}, {"input": {"head": []}}]}
                    """);
            Map<String, Object> result = judge(user, reference, spec);
            assertEquals("accepted", result.get("status"));
            assertEquals(List.of(3L, 2L, 1L), first(result).get("actual"));
        }

        @Test
        void linksTheTailForCycleInputs() throws Exception {
            String reference = "class Solution { public boolean hasCycle(ListNode h) { ListNode s = h, f = h; while (f != null && f.next != null) { s = s.next; f = f.next.next; if (s == f) return true; } return false; } }";
            String user = """
                    class Solution:
                        def has_cycle(self, head: Optional[ListNode]) -> bool:
                            seen = set()
                            while head:
                                if head in seen:
                                    return True
                                seen.add(head)
                                head = head.next
                            return False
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
                    class Solution:
                        def lca(self, root: TreeNode, p: TreeNode, q: TreeNode) -> TreeNode:
                            while True:
                                if p.val < root.val and q.val < root.val:
                                    root = root.left
                                elif p.val > root.val and q.val > root.val:
                                    root = root.right
                                else:
                                    return root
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
                    class Solution:
                        def invert(self, root):
                            if root:
                                root.left, root.right = self.invert(root.right), self.invert(root.left)
                            return root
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
            String lazy = "class Solution:\n    def copy(self, head):\n        return head\n";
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
                    class Solution:
                        def clone(self, node: Optional[Node]) -> Optional[Node]:
                            copies = {}
                            def copy(n):
                                if n not in copies:
                                    copies[n] = Node(n.val)
                                    copies[n].neighbors = [copy(x) for x in n.neighbors]
                                return copies[n]
                            return copy(node) if node else None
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
        void runsDesignOperationsWithPythonMethodNames() throws Exception {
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
                    class MinStack:
                        def __init__(self):
                            self.stack = []

                        def push(self, val: int) -> None:
                            self.stack.append((val, min(val, self.stack[-1][1]) if self.stack else val))

                        def pop(self) -> None:
                            self.stack.pop()

                        def top(self) -> int:
                            return self.stack[-1][0]

                        def get_min(self) -> int:
                            return self.stack[-1][1]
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
            assertEquals("wrong_answer", judge(user.replace("[-1][1]\n", "[-1][0]\n"), reference, spec).get("status"));
        }

        @Test
        void comparesTheMutatedArgument() throws Exception {
            String reference = "class Solution { public void reverse(char[] a) { for (int i = 0, j = a.length - 1; i < j; i++, j--) { char t = a[i]; a[i] = a[j]; a[j] = t; } } }";
            String user = "class Solution:\n    def reverse(self, a: list[str]) -> None:\n        a.reverse()\n";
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
                    import json

                    class Codec:
                        def encode(self, strs: list[str]) -> str:
                            return json.dumps(strs)

                        def decode(self, s: str) -> list[str]:
                            return json.loads(s)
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
        void letsTheCheckerJudgeThePythonAnswer() throws Exception {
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
            String other = "class Solution:\n    def order(self, n):\n        return (1, 0)\n";
            String wrong = "class Solution:\n    def order(self, n):\n        return [1, 1]\n";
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

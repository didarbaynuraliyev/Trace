package dev.trace.runner;

import static org.junit.jupiter.api.Assertions.assertEquals;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.Timeout;
import org.junit.jupiter.api.io.TempDir;

class JudgeTest {
    @TempDir
    Path job;

    private Map<String, Object> judge(String user, String reference, Map<String, Object> spec, String... helpers) throws Exception {
        write("user/Solution.java", user);
        write("ref/Solution.java", reference);
        for (int i = 0; i + 1 < helpers.length; i += 2) write("ref/" + helpers[i], helpers[i + 1]);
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

    private static Object firstError(Map<String, Object> result) {
        return Jobs.maps(result.get("tests")).get(0).get("error");
    }

    @Nested
    class Design {
        private static final String MIN_STACK = """
                class MinStack {
                    private final Deque<int[]> stack = new ArrayDeque<>();
                    public MinStack() {}
                    public void push(int val) { stack.push(new int[] {val, stack.isEmpty() ? val : Math.min(val, stack.peek()[1])}); }
                    public void pop() { stack.pop(); }
                    public int top() { return stack.peek()[0]; }
                    public int getMin() { return stack.peek()[1]; }
                }
                """;
        private static final String SPEC = """
                {"kind": "design", "design": {"className": "MinStack", "constructor": {"params": []}, "methods": [
                  {"method": "push", "params": [{"name": "val", "type": "int"}], "returns": "void"},
                  {"method": "pop", "params": [], "returns": "void"},
                  {"method": "top", "params": [], "returns": "int"},
                  {"method": "getMin", "params": [], "returns": "int"}]},
                 "tests": [{"input": {"ops": ["MinStack", "push", "push", "getMin", "pop", "top"], "args": [[], [1], [3], [], [], []]}}]}
                """;

        @Test
        void runsOperationSequencesAndRecordsReturnValues() throws Exception {
            Map<String, Object> result = judge(MIN_STACK, MIN_STACK, spec(SPEC));
            assertEquals("accepted", result.get("status"));
            assertEquals(java.util.Arrays.asList(null, null, null, 1L, null, 1L), Jobs.maps(result.get("tests")).get(0).get("expected"));
        }

        @Test
        void reportsWrongOperationResults() throws Exception {
            String broken = MIN_STACK.replace("return stack.peek()[1];", "return stack.peek()[0];");
            assertEquals("wrong_answer", judge(broken, MIN_STACK, spec(SPEC)).get("status"));
        }
    }

    @Nested
    class ReturnedValues {
        private static final String SPEC = """
                {"signature": {"method": "values", "params": [{"name": "n", "type": "int"}], "returns": "List<Integer>"},
                 "timeLimitMs": 300, "tests": [{"input": {"n": 1}}]}
                """;
        private static final String REFERENCE = "class Solution { public List<Integer> values(int n) { return List.of(n); } }";

        private static String returning(String body) {
            return """
                    class Solution {
                        public List<Integer> values(int n) {
                            return new AbstractList<Integer>() {
                                public Integer get(int i) { %1$s return 0; }
                                public int size() { return 1; }
                                public Iterator<Integer> iterator() {
                                    return new Iterator<Integer>() {
                                        public boolean hasNext() { %1$s return true; }
                                        public Integer next() { return 0; }
                                    };
                                }
                            };
                        }
                    }
                    """.formatted(body);
        }

        @Test
        @Timeout(20)
        void aValueThatNeverFinishesReadingHitsTheTimeLimit() throws Exception {
            String user = returning("try { Thread.sleep(Long.MAX_VALUE); } catch (InterruptedException e) { }");
            assertEquals("time_limit", judge(user, REFERENCE, spec(SPEC)).get("status"));
        }

        @Test
        @Timeout(20)
        void aValueThatFailsWhileBeingReadIsARuntimeError() throws Exception {
            String user = returning("if (n > 0) throw new IllegalStateException(\"broken\");");
            assertEquals("runtime_error", judge(user, REFERENCE, spec(SPEC)).get("status"));
        }
    }

    @Nested
    class InPlace {
        @Test
        void comparesTheMutatedArgument() throws Exception {
            String code = "class Solution { public void reverse(int[] a) { for (int i = 0, j = a.length - 1; i < j; i++, j--) { int t = a[i]; a[i] = a[j]; a[j] = t; } } }";
            Map<String, Object> spec = spec("""
                    {"signature": {"method": "reverse", "params": [{"name": "a", "type": "int[]"}], "returns": "void"},
                     "inPlace": "a", "tests": [{"input": {"a": [1, 2, 3]}, "expected": [3, 2, 1]}]}
                    """);
            assertEquals("accepted", judge(code, code, spec).get("status"));
        }
    }

    @Nested
    class Adapters {
        @Test
        void linksTheTailForCycleInputs() throws Exception {
            String code = "class Solution { public boolean hasCycle(ListNode h) { ListNode s = h, f = h; while (f != null && f.next != null) { s = s.next; f = f.next.next; if (s == f) return true; } return false; } }";
            Map<String, Object> spec = spec("""
                    {"signature": {"method": "hasCycle", "params": [{"name": "head", "type": "ListNode"}], "returns": "boolean"},
                     "supportClasses": ["ListNode"], "cycle": {"list": "head", "pos": "pos"},
                     "tests": [{"input": {"head": [3, 2, 0, -4], "pos": 1}, "expected": true}, {"input": {"head": [1, 2], "pos": -1}, "expected": false}]}
                    """);
            assertEquals("accepted", judge(code, code, spec).get("status"));
        }

        @Test
        void resolvesNodeReferencesAndReturnsNodeValues() throws Exception {
            String code = "class Solution { public TreeNode lca(TreeNode root, TreeNode p, TreeNode q) { while (true) { if (p.val < root.val && q.val < root.val) root = root.left; else if (p.val > root.val && q.val > root.val) root = root.right; else return root; } } }";
            Map<String, Object> spec = spec("""
                    {"signature": {"method": "lca", "params": [{"name": "root", "type": "TreeNode"}, {"name": "p", "type": "TreeNode"}, {"name": "q", "type": "TreeNode"}], "returns": "TreeNode"},
                     "supportClasses": ["TreeNode"], "nodeRefs": {"p": "root", "q": "root"}, "output": "nodeValue",
                     "tests": [{"input": {"root": [6, 2, 8, 0, 4, 7, 9], "p": 2, "q": 4}, "expected": 2}]}
                    """);
            assertEquals("accepted", judge(code, code, spec).get("status"));
        }

        @Test
        void rejectsCopiesThatReuseInputNodes() throws Exception {
            String lazy = "class Solution { public Node copy(Node head) { return head; } }";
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
            Map<String, Object> spec = spec("""
                    {"signature": {"method": "copy", "params": [{"name": "head", "type": "Node"}], "returns": "Node"},
                     "supportClasses": ["RandomNode"], "distinctFrom": "head",
                     "tests": [{"input": {"head": [[7, null], [13, 0], [11, 1]]}}]}
                    """);
            Map<String, Object> result = judge(lazy, deep, spec);
            assertEquals("wrong_answer", result.get("status"));
            assertEquals("The answer reuses nodes from the input. It must be a deep copy made of new nodes.", firstError(result));
        }

        @Test
        void rebuildsGraphsFromAdjacencyLists() throws Exception {
            String code = """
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
            Map<String, Object> spec = spec("""
                    {"signature": {"method": "clone", "params": [{"name": "node", "type": "Node"}], "returns": "Node"},
                     "supportClasses": ["GraphNode"], "distinctFrom": "node",
                     "tests": [{"input": {"node": [[2, 4], [1, 3], [2, 4], [1, 3]]}, "expected": [[2, 4], [1, 3], [2, 4], [1, 3]]}]}
                    """);
            assertEquals("accepted", judge(code, code, spec).get("status"));
        }
    }

    @Nested
    class CustomChecker {
        private static final String CHECKER = """
                class Checker {
                    static String check(Map<String, Object> input, Object expected, Object actual) {
                        List<?> order = (List<?>) actual;
                        return order.size() == 2 && order.contains(0L) && order.contains(1L) ? null : "Not a valid order";
                    }
                }
                """;
        private static final String SPEC = """
                {"signature": {"method": "order", "params": [{"name": "n", "type": "int"}], "returns": "int[]"}, "compare": "custom",
                 "tests": [{"input": {"n": 2}}]}
                """;

        @Test
        void acceptsAnyAnswerTheCheckerAccepts() throws Exception {
            String reference = "class Solution { public int[] order(int n) { return new int[] {0, 1}; } }";
            String other = "class Solution { public int[] order(int n) { return new int[] {1, 0}; } }";
            assertEquals("accepted", judge(other, reference, spec(SPEC), "Checker.java", CHECKER).get("status"));
        }

        @Test
        void showsTheCheckerMessage() throws Exception {
            String reference = "class Solution { public int[] order(int n) { return new int[] {0, 1}; } }";
            String wrong = "class Solution { public int[] order(int n) { return new int[] {1, 1}; } }";
            Map<String, Object> result = judge(wrong, reference, spec(SPEC), "Checker.java", CHECKER);
            assertEquals(List.of("wrong_answer", "Not a valid order"), List.of(result.get("status"), firstError(result)));
        }
    }
}

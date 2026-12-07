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

class TypeScriptJudgeTest {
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
            class Solution {
                twoSum(nums: number[], target: number): number[] {
                    const seen = new Map<number, number>();
                    for (let i = 0; i < nums.length; i++) {
                        const at = seen.get(target - nums[i]);
                        if (at !== undefined) return [at, i];
                        seen.set(nums[i], i);
                    }
                    return [];
                }
            }
            """;

    @TempDir
    Path job;

    @BeforeAll
    static void needsTypeScript() {
        assumeTrue(TypeScriptToolchain.installed() && Tools.available("node", "--version"),
                "node and " + TypeScriptToolchain.COMPILER + " are only in the trace-runner-typescript image");
    }

    private Map<String, Object> judge(String user, String reference, Map<String, Object> spec, String... helpers) throws Exception {
        write("user/solution.ts", user);
        write("ref/Solution.java", reference);
        for (int i = 0; i + 1 < helpers.length; i += 2) write("ref/" + helpers[i], helpers[i + 1]);
        spec.put("language", "typescript");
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

    private static Map<String, Object> oneInt(String method, String returns, String tests) {
        return spec("""
                {"signature": {"method": "%s", "params": [{"name": "n", "type": "int"}], "returns": "%s"}, "tests": %s}
                """.formatted(method, returns, tests));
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
        void compilesTheGeneratedStarterAndJudgesItsEmptyAnswer() throws Exception {
            String starter = "class Solution {\n    twoSum(nums: number[], target: number): number[] {\n        \n    }\n}\n";
            Map<String, Object> result = judge(starter, TWO_SUM_REFERENCE, spec(TWO_SUM_SPEC));
            assertEquals("wrong_answer", result.get("status"));
            assertNull(first(result).get("actual"));
        }

        @Test
        void acceptsAnExportedClass() throws Exception {
            assertEquals("accepted", judge("export " + TWO_SUM, TWO_SUM_REFERENCE, spec(TWO_SUM_SPEC)).get("status"));
        }

        @Test
        void findsMethodsWrittenAsArrowFunctionFields() throws Exception {
            String reference = "class Solution { public int twice(int n) { return 2 * n; } }";
            String user = "class Solution {\n    twice = (n: number): number => 2 * n;\n}\n";
            assertEquals("accepted", judge(user, reference, oneInt("twice", "int", "[{\"input\": {\"n\": 4}}]")).get("status"));
        }

        @Test
        void keepsRecursionThatGoesDeep() throws Exception {
            String reference = "class Solution { public int depth(int n) { int d = 0; for (int i = 0; i < n; i++) d++; return d; } }";
            String user = """
                    class Solution {
                        depth(n: number): number {
                            return n === 0 ? 0 : this.depth(n - 1) + 1;
                        }
                    }
                    """;
            Map<String, Object> result = judge(user, reference, oneInt("depth", "int", "[{\"input\": {\"n\": 100000}}]"));
            assertEquals("accepted", result.get("status"));
        }

        @Test
        void convertsDoublesCharsAndLongs() throws Exception {
            String reference = "class Solution { public double scale(double x, char c, long n) { return x * n + (c - 'a'); } }";
            String user = """
                    class Solution {
                        scale(x: number, c: string, n: number): number {
                            return x * n + (c.charCodeAt(0) - "a".charCodeAt(0));
                        }
                    }
                    """;
            Map<String, Object> spec = spec("""
                    {"signature": {"method": "scale", "params": [{"name": "x", "type": "double"}, {"name": "c", "type": "char"}, {"name": "n", "type": "long"}], "returns": "double"},
                     "tests": [{"input": {"x": 2.5, "c": "c", "n": 10000000000}}]}
                    """);
            assertEquals("accepted", judge(user, reference, spec).get("status"));
        }

        @Test
        void writesABigIntAnswerExactly() throws Exception {
            String reference = "class Solution { public long square(int n) { return (long) n * n; } }";
            String exact = "class Solution {\n    square(n: number): bigint {\n        return BigInt(n) * BigInt(n);\n    }\n}\n";
            String rounded = "class Solution {\n    square(n: number): number {\n        return n * n;\n    }\n}\n";
            Map<String, Object> spec = oneInt("square", "long", "[{\"input\": {\"n\": 2147483647}}]");
            Map<String, Object> result = judge(exact, reference, spec);
            assertEquals("accepted", result.get("status"));
            assertEquals(4611686014132420609L, first(result).get("actual"));
            assertEquals("wrong_answer", judge(rounded, reference, oneInt("square", "long", "[{\"input\": {\"n\": 2147483647}}]")).get("status"));
        }
    }

    @Nested
    class WrongAnswers {
        private static final String OFF_BY_ONE = TWO_SUM.replace("return [at, i];", "return [at, i + 1];");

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
        void pointsATypeErrorAtTheUsersLineAndColumn() throws Exception {
            String broken = TWO_SUM.replace("const seen = new Map<number, number>();",
                    "const seen = new Map<number, number>();\n        const size: string = seen.size;");
            Map<String, Object> result = judge(broken, TWO_SUM_REFERENCE, spec(TWO_SUM_SPEC));
            Map<String, Object> error = Jobs.maps(result.get("compileErrors")).get(0);
            assertEquals("compile_error", result.get("status"));
            assertEquals("solution.ts", error.get("file"));
            assertEquals(4L, error.get("line"));
            assertEquals(15L, error.get("column"));
            assertEquals("Line 4: Type 'number' is not assignable to type 'string'.", result.get("message"));
        }

        @Test
        void checksTypesStrictly() throws Exception {
            String loose = TWO_SUM.replace("twoSum(nums: number[], target: number)", "twoSum(nums, target: number)");
            Map<String, Object> result = judge(loose, TWO_SUM_REFERENCE, spec(TWO_SUM_SPEC));
            assertEquals("compile_error", result.get("status"));
            assertTrue(String.valueOf(result.get("message")).contains("implicitly has an 'any' type"), String.valueOf(result.get("message")));
        }

        @Test
        void treatsAnErrorWhileLoadingAsACompileError() throws Exception {
            String broken = "const settings = null as unknown as { size: number };\n\nconst size = settings.size;\n" + TWO_SUM;
            Map<String, Object> result = judge(broken, TWO_SUM_REFERENCE, spec(TWO_SUM_SPEC));
            Map<String, Object> error = Jobs.maps(result.get("compileErrors")).get(0);
            assertEquals("compile_error", result.get("status"));
            assertEquals(3L, error.get("line"));
            assertEquals("TypeError: Cannot read properties of null (reading 'size')", error.get("message"));
        }

        @Test
        void explainsAMissingMethodInTypeScriptTerms() throws Exception {
            String renamed = TWO_SUM.replace("twoSum(", "two_sum(");
            Map<String, Object> result = judge(renamed, TWO_SUM_REFERENCE, spec(TWO_SUM_SPEC));
            assertEquals("signature_error", result.get("status"));
            assertEquals("Class Solution has no method twoSum(nums: number[], target: number): number[]. "
                    + "Keep the method signature from the starter code.", result.get("message"));
        }

        @Test
        void asksForTheSolutionClass() throws Exception {
            String loose = "function twoSum(nums: number[], target: number): number[] {\n    return [];\n}\n";
            Map<String, Object> result = judge(loose, TWO_SUM_REFERENCE, spec(TWO_SUM_SPEC));
            assertEquals(List.of("signature_error", "Your code must define a class named Solution"),
                    List.of(result.get("status"), result.get("message")));
        }

        @Test
        void pointsARuntimeErrorAtTheUsersTypeScriptLine() throws Exception {
            String failing = "type Pair = [number, number];\n\ninterface Lookup {\n    find(value: number): number;\n}\n\n"
                    + TWO_SUM.replace("const seen = new Map<number, number>();",
                    "const lookup = null as unknown as Lookup;\n        lookup.find(target);\n        const seen = new Map<number, number>();");
            Map<String, Object> result = judge(failing, TWO_SUM_REFERENCE, spec(TWO_SUM_SPEC));
            assertEquals("runtime_error", result.get("status"));
            assertEquals("TypeError: Cannot read properties of null (reading 'find')", first(result).get("error"));
            assertEquals(10, first(result).get("errorLine"));
        }

        @Test
        @Timeout(30)
        void stopsALoopThatNeverEndsAndKeepsWhatItPrinted() throws Exception {
            Map<String, Object> spec = spec(TWO_SUM_SPEC);
            spec.put("timeLimitMs", 100);
            String spinning = TWO_SUM.replace("const seen = new Map<number, number>();",
                    "const seen = new Map<number, number>();\n        console.log(\"spinning\");\n        while (seen.size === 0) {}");
            Map<String, Object> result = judge(spinning, TWO_SUM_REFERENCE, spec);
            assertEquals("time_limit", result.get("status"));
            assertEquals(1, Jobs.list(result.get("tests")).size());
            assertEquals("spinning\n", first(result).get("stdout"));
        }

        @Test
        @Timeout(60)
        void reportsAHeapThatOutgrowsItsLimit() throws Exception {
            String hoarding = TWO_SUM.replace("const seen = new Map<number, number>();",
                    "const hoard: number[][] = [];\n        while (hoard.length >= 0) hoard.push(new Array(100_000).fill(target));\n        const seen = new Map<number, number>();");
            Map<String, Object> result = judge(hoarding, TWO_SUM_REFERENCE, spec(TWO_SUM_SPEC));
            assertEquals("runtime_error", result.get("status"));
            assertTrue(String.valueOf(first(result).get("error")).contains(Language.TYPESCRIPT.memoryError()));
        }

        @Test
        void reportsCodeThatEndsTheProcessAsARuntimeError() throws Exception {
            String exiting = TWO_SUM.replace("const seen = new Map<number, number>();",
                    "(globalThis as any).process.exit(3);\n        const seen = new Map<number, number>();");
            Map<String, Object> result = judge(exiting, TWO_SUM_REFERENCE, spec(TWO_SUM_SPEC));
            assertEquals("runtime_error", result.get("status"));
            assertTrue(String.valueOf(first(result).get("error")).contains("exit code 3"));
        }

        @Test
        void keepsEachTestsPrintedOutput() throws Exception {
            String chatty = TWO_SUM.replace("const seen = new Map<number, number>();",
                    "const seen = new Map<number, number>();\n        console.log(\"target\", target);");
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
                    class Solution {
                        reverseList(head: ListNode | null): ListNode | null {
                            let prev: ListNode | null = null;
                            while (head !== null) {
                                const next: ListNode | null = head.next;
                                head.next = prev;
                                prev = head;
                                head = next;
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
        }

        @Test
        void linksTheTailForCycleInputs() throws Exception {
            String reference = "class Solution { public boolean hasCycle(ListNode h) { ListNode s = h, f = h; while (f != null && f.next != null) { s = s.next; f = f.next.next; if (s == f) return true; } return false; } }";
            String user = """
                    class Solution {
                        hasCycle(head: ListNode | null): boolean {
                            const seen = new Set<ListNode>();
                            for (let node = head; node !== null; node = node.next) {
                                if (seen.has(node)) return true;
                                seen.add(node);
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
                    class Solution {
                        lca(root: TreeNode | null, p: TreeNode | null, q: TreeNode | null): TreeNode | null {
                            let node = root!;
                            while (true) {
                                if (p!.val < node.val && q!.val < node.val) node = node.left!;
                                else if (p!.val > node.val && q!.val > node.val) node = node.right!;
                                else return node;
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
                    class Solution {
                        invert(root: TreeNode | null): TreeNode | null {
                            if (root !== null) [root.left, root.right] = [this.invert(root.right), this.invert(root.left)];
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
            String lazy = "class Solution {\n    copy(head: Node | null): Node | null {\n        return head;\n    }\n}\n";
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
                    class Solution {
                        clone(node: Node | null): Node | null {
                            const copies = new Map<Node, Node>();
                            const copy = (n: Node): Node => {
                                let made = copies.get(n);
                                if (made === undefined) {
                                    made = new Node(n.val);
                                    copies.set(n, made);
                                    made.neighbors = n.neighbors.map(copy);
                                }
                                return made;
                            };
                            return node === null ? null : copy(node);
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
        void runsDesignOperationsWithTheJavaMethodNames() throws Exception {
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
                    class MinStack {
                        private readonly stack: Array<[number, number]> = [];

                        push(val: number): void {
                            const below = this.stack.at(-1);
                            this.stack.push([val, below === undefined ? val : Math.min(val, below[1])]);
                        }

                        pop(): void {
                            this.stack.pop();
                        }

                        top(): number {
                            return this.stack[this.stack.length - 1][0];
                        }

                        getMin(): number {
                            return this.stack[this.stack.length - 1][1];
                        }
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
            String wrong = user.replace("return this.stack[this.stack.length - 1][1];", "return this.stack[this.stack.length - 1][0];");
            assertEquals("wrong_answer", judge(wrong, reference, spec).get("status"));
        }

        @Test
        void comparesTheMutatedArgument() throws Exception {
            String reference = "class Solution { public void reverse(char[] a) { for (int i = 0, j = a.length - 1; i < j; i++, j--) { char t = a[i]; a[i] = a[j]; a[j] = t; } } }";
            String user = "class Solution {\n    reverse(a: string[]): void {\n        a.reverse();\n    }\n}\n";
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
                    class Codec {
                        encode(strs: string[]): string {
                            return JSON.stringify(strs);
                        }

                        decode(s: string): string[] {
                            return JSON.parse(s) as string[];
                        }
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
        void letsTheCheckerJudgeTheTypeScriptAnswer() throws Exception {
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
            String other = "class Solution {\n    order(n: number): number[] {\n        return new Set([1, 0]) as unknown as number[];\n    }\n}\n";
            String wrong = "class Solution {\n    order(n: number): number[] {\n        return [1, 1];\n    }\n}\n";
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

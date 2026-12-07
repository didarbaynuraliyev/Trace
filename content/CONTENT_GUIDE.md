# Writing a problem

Every problem lives in `content/problems/<slug>/`, where `<slug>` matches `content/roadmap.json`. A problem shows up in the app as soon as `meta.json` and `Solution.java` exist (or `meta.json` and `starter/` for a project exercise), so add all files before you consider it done.

`content/problems/two-sum/` is the reference example. Copy its shape.

```
content/problems/<slug>/
├── meta.json        judge settings: signature, comparison mode, complexity
├── problem.md       statement in our own words (no examples, they come from tests.json)
├── tests.json       examples (shown to the user) and hidden tests
├── Solution.java    reference solution: the oracle for expected outputs and the code shown in "Solution"
├── Generator.java   optional: large random inputs that separate good from bad complexity
├── solution.py      optional: the Python version (see "Other languages" below)
├── hints.json       exactly three graduated hints, the second one visual
├── solution.md      write-up: intuition, brute force, optimal, complexity, pitfalls
└── trace.ts         step-by-step animation of Solution.java
```

Never copy text, examples or code from other practice sites. Write statements, examples, hints and solutions yourself.

## meta.json

```json
{
  "pattern": "Hash map: remember what you've seen",
  "complexity": { "time": "O(n)", "space": "O(n)" },
  "signature": {
    "method": "twoSum",
    "params": [{ "name": "nums", "type": "int[]" }, { "name": "target", "type": "int" }],
    "returns": "int[]"
  },
  "compare": "unordered",
  "timeLimitMs": 2000
}
```

- **Types** the judge can convert: `int long double boolean char String`, their boxed forms, any array of those (`int[]`, `char[][]`, `String[]`), `List<...>` of any of those (`List<List<Integer>>`), `ListNode`, `TreeNode`. JSON shapes: arrays are JSON arrays, `char` is a one-letter string, `ListNode`/`TreeNode` use level-order arrays with `null` for a missing child (`[1,null,2]`).
- **compare**: `exact` (default), `unordered` (top-level order doesn't matter, e.g. Top K), `unordered-deep` (order doesn't matter at any level, e.g. Group Anagrams, 3Sum). Floating point numbers always compare with a 1e-5 tolerance.
- **kind**: omit for normal problems. For encode/decode problems use `"kind": "roundtrip"` plus `"roundtrip": { "signature": { ...decode method... } }`. The judge calls `decode(encode(input))` on two separate instances and expects the original first argument back.
- **supportClasses**: `["ListNode"]`, `["TreeNode"]`, `["RandomNode"]` (a `Node` with `val`, `next`, `random`) or `["GraphNode"]` (a `Node` with `val`, `List<Node> neighbors`) when the signature uses them. JSON shapes: ListNode `[1,2,3]`, TreeNode level order `[1,null,2]`, RandomNode `[[7,null],[13,0]]` (value, index of the random target), GraphNode adjacency list `[[2,4],[1,3],[2,4],[1,3]]` (node values are 1..n). A `null` ListNode/TreeNode/Node answer is reported as `[]`.

### Special problem shapes

| Setting | Use it for | Example |
|---|---|---|
| `"kind": "design"` + `"design": { "className", "constructor": { "params" }, "methods": [signatures] }` | Classes driven by a sequence of calls (Min Stack, LRU Cache, Trie, Twitter…). Omit `signature`. | `content/problems/min-stack` |
| `"className": "Codec"` | A class name other than `Solution`, e.g. serialize/deserialize. | |
| `"inPlace": "<param>"` | `void` methods that modify an argument; the judge compares that argument after the call. | rotate-image, reorder-list |
| `"cycle": { "list": "head", "pos": "pos" }` + `"extraInputs": [{ "name": "pos", "type": "int" }]` | Linked list cycles: the input has an extra `pos` (index the tail links to, `-1` for none). | linked-list-cycle |
| `"nodeRefs": { "p": "root", "q": "root" }` + `"output": "nodeValue"` | Parameters that are nodes *inside* another tree, given by value; the returned node is compared by its value. | LCA |
| `"distinctFrom": "<param>"` | Deep copies: the answer may not reuse any node of that argument. | clone-graph, copy-list-with-random-pointer |
| `"compare": "custom"` + `Checker.java` | Several valid answers that no compare mode can equate. | course-schedule-ii, alien-dictionary |

**Design problems.** Each test input is `{ "ops": ["MinStack", "push", "getMin"], "args": [[], [3], []] }` and the expected output has one entry per op: `null` for the constructor and `void` methods, otherwise the return value. Starter code, the operations table in the statement, and the trace input all use this shape; the trace returns the outputs list. Generators return `Map.of("ops", List<String>, "args", List<List<Object>>)`.

**Custom checker.** `Checker.java` sits next to `Solution.java`:

```java
class Checker {
    static String check(Map<String, Object> input, Object expected, Object actual) {
        return ok ? null : "Explain what is wrong";
    }
}
```

Values arrive as JSON: `Long`, `Double`, `String`, `Boolean`, `List`, `Map`. `expected` is the reference solution's answer. Return `null` to accept. The trace must reproduce the reference solution's exact answer because the content test compares them exactly.
- `timeLimitMs` applies to examples and hidden tests. Stress tests get their own limit: 10× the reference time plus 0.5 s, at least 1 s.

The starter code shown in the editor is generated from the signature, so make the parameter names readable.

## tests.json

```json
{
  "examples": [
    { "input": { "nums": [4, 9, 1, 6], "target": 7 }, "expected": [2, 3], "explanation": "nums[2] + nums[3] = 1 + 6 = 7." }
  ],
  "hidden": [
    { "input": { "nums": [1, 2], "target": 3 } }
  ]
}
```

- **examples**: 2–3 small inputs with hand-written `expected` and usually an `explanation`. They are shown in the statement, used by "Run", and animate the visual hint and the solution, so keep them small (an animation of more than 400 frames fails the content test) and interesting.
- **hidden**: at least 8 inputs covering edge cases: smallest sizes, duplicates, negatives, all-equal, already-sorted, extremes of the constraints, tricky orderings. Leave out `expected`; `verify --fill` computes it from `Solution.java`.
- Every input must have exactly **one** correct output under the compare mode. If the problem allows several answers that the compare mode can't equate, choose inputs where the answer is unique.
- Input keys must equal the parameter names in `meta.json`.

## Solution.java

```java
class Solution {
    public int[] twoSum(int[] nums, int target) {
        ...
    }
}
```

- `class Solution`, not public, no package. `java.util.*`, `java.util.function.*` and `java.util.stream.*` are imported automatically, so don't add imports.
- The optimal, interview-quality solution: clear names, no comments, no debugging output.
- `trace.ts` points at its line numbers, so if you edit it, update the trace.

## Generator.java (optional, recommended when a naive solution is asymptotically slower)

```java
class Generator {
    static List<Map<String, Object>> generate(Random rnd) {
        List<Map<String, Object>> tests = new ArrayList<>();
        int[] nums = new int[300_000];
        ...
        tests.add(Map.of("nums", nums, "target", 6_000_003));
        return tests;
    }
}
```

Return 1–3 inputs (parameter name → Java value). Size them so the reference finishes in well under 100 ms while the next-worse complexity takes several seconds. A modern laptop does roughly 10⁹ simple loop steps per second, so for O(n²) vs O(n) use n ≥ 2·10⁵. Make sure the slow solution can't exit early by luck (for example, put the answer at the end). The answer must still be unique.

## approaches/ (optional): several solutions, ranked

Adding approaches to more problems? Start with `content/APPROACHES_GUIDE.md`: the workflow, the rules for picking the best approach, and lessons learned.

The top-level `Solution.java`, `trace.ts` and `solution.md` are always the **best** approach. Slower or weaker alternatives live in `approaches/<id>/`, each with three files:

- `Solution.java`: a complete, correct solution with the same signature.
- `trace.ts`: its animation, following the same rules as the main trace and synced to *this* `Solution.java`.
- `explanation.md`: `## How it works` (steps), `## Complexity` (time and space bullets), `## Compared with the best approach` (one short paragraph: what it costs, and when it would still be a fine choice).

List them in `meta.json`, from simplest to strongest, and describe the best one:

```json
"best": { "title": "One-pass hash map", "why": "One or two sentences on why it beats every alternative." },
"approaches": [
  { "id": "brute-force", "title": "Brute force: check every pair", "time": "O(n²)", "space": "O(1)", "tle": true,
    "verdict": "Why it loses, with a concrete number when you can." },
  { "id": "sort-two-pointers", "title": "Sort indices + two pointers", "time": "O(n log n)", "space": "O(n)", "tle": false,
    "verdict": "Accepted, but …" }
]
```

`tle` and `oom` are claims the runner proves. `verify` judges every approach against the full test set, in a separate JVM with the app's own limits (`-Xmx1g -XX:+UseG1GC -XX:ActiveProcessorCount=2`), so what it proves is what a user sees. With `"tle": true` the approach must pass every test it finishes and then hit the time limit on a hidden or stress test; with `"oom": true` it must do the same but fail with an `OutOfMemoryError`; with neither, it must be accepted. At most one of them can be true. The content test runs each approach's trace on every example. See `two-sum` for a complete example.

## problem.md

The statement only, in Markdown: what is given, what to return, the rules. Then a `### Constraints` list and optionally a `### Follow-up`. Use `code` for identifiers and `·10⁵` style numbers. Don't include examples. They're rendered from `tests.json`.

## hints.json

Exactly three hints, from gentle to complete:

1. **Nudge**: the question to ask yourself, or why brute force is slow. No algorithm names that give it away.
2. **Visual**: a sentence plus `"visual": { "example": 0, "until": "<label>", "caption": "..." }`. The app plays the trace of that example from the start up to and including the first frame whose label is `<label>`, with the code hidden. Pick the moment that shows the key idea without revealing the whole solution, and label that frame in `trace.ts`.
3. **Approach**: the algorithm in a few bullets plus the target time and space complexity.

`body` is Markdown.

## solution.md

Sections, in order: `## Intuition`, `## Brute force` (with its complexity), `## <name of the optimal approach>`, `## Complexity` (time and space, one bullet each), `## Pitfalls` (two to four bullets). Short paragraphs, concrete examples.

When the problem has an `approaches/` folder (below), leave out the `## Brute force` section: every slower approach gets its own write-up instead.

## trace.ts

A generator that runs the reference algorithm on an input and yields frames. The app renders each frame and highlights `line` in `Solution.java`.

```ts
import type { TraceFn } from '@viz';

const trace: TraceFn<{ nums: number[]; target: number }> = function* ({ nums, target }, v) {
  const arr = v.array('nums', nums);
  const seen = v.map('seen  (value → index)');
  for (let i = 0; i < nums.length; i++) {
    arr.pointer('i', i).mark(i, 'active');
    yield v.frame(5, `need = ${target - nums[i]}`);
    ...
  }
  return [];
};

export default trace;
```

Rules:

- Follow `Solution.java` exactly: same algorithm, same order of operations, same result. The content test runs the trace on every test with an `expected` value and compares the return value using the problem's compare mode.
- Use `import type` only. The input is a deep copy, so mutating it is fine.
- Every `frame(line, note, label?)` snapshots all structures. `line` is the 1-based line in `Solution.java` that the step corresponds to (or `null`). `note` is one short sentence explaining *why*, not just what ("2 is not in the map yet, so store 7 → 1"). Aim for 15–120 frames per example.
- Create structures in the order they should appear on screen: the main array or string first, then variables, then maps, sets and stacks.

### Viz API

| Call | Draws |
|---|---|
| `v.array(label, values, { style })` | A row of cells. `style: 'cells'` (default), `'chars'` (for strings, pass `s.split('')`), `'bars'` (heights, for histograms and water). |
| `v.map(label)` | A key → value table, in insertion order. Values may be scalars or arrays. |
| `v.set(label)` | A set of chips. |
| `v.vars(label?)` | Named scalar variables (`i`, `need`, `best`…). |
| `v.stack(label)` / `v.queue(label)` | A vertical stack (top at the top) / a horizontal queue (front on the left). |
| `v.grid(label, cells, { rowLabels, colLabels })` | A 2-D table: matrices, boards, DP tables. |
| `v.linked(label)` | Linked-list nodes with `next` (solid), `prev` (dashed) and `random` (purple) arrows. Nodes stay where they are while arrows change, so rewiring is visible. |
| `v.tree(label, levelOrder?, { mode })` | A tree. `'binary'` (default) builds from a level-order array and lays nodes out by in-order position; `'nary'` is for tries, with edge labels. Heaps: `v.tree('heap', heapArray)` and `setLevelOrder` after each change. |
| `v.graph(label, { directed })` | Nodes and edges in a circle, or at `{x, y}` coordinates when every node has them. Weighted edges show their weight; `badge` shows a value above a node (distance, in-degree). |
| `v.frame(line, note, label?)` | Takes the snapshot. Yield its result. |

Handles return themselves, so calls chain: `arr.pointer('l', l).pointer('r', r).range(l, r)`.

- **array**: `get(i)`, `set(i, v)`, `setAll(values)`, `push(v)`, `pop()`, `swap(i, j)`, `pointer(name, i | null)` (an arrow under the cell; `null` removes it), `mark(i | i[], mark)` (for the next frame only), `keep(i | i[], mark | null)` (stays until changed), `range(lo, hi)` / `range(null)` (shaded inclusive window), `fill(i, level)` (bars only: water drawn up to `level`).
- **map**: `get`, `has`, `set`, `delete`, `clear`, `size`, `keys`, `entries`, `mark(key, mark)`, `keep(key, mark | null)`.

A `null` array cell renders as an empty slot, which is useful for result arrays that fill up over time. `fill(i, 0)` removes water from a bar. A one-frame `mark` shows over a lasting `keep`. JavaScript can produce `-0` (for example `0 * -1`), which the content test treats as different from `0`; normalize with `x || 0` when you multiply.
- **set**: `has`, `add`, `delete`, `clear`, `size`, `values`, `mark(value, mark)`, `keep(value, mark | null)`.
- **vars**: `get(name)`, `set(name, value)`, `mark(name, mark)`.
- **stack/queue**: `push` (stack: on top, queue: at the back), `pop` (stack top), `shift` (queue front), `peek` (stack top / queue front), `peekEnd`, `popBack`, `unshift` (deque use), `mark(index, mark)`; `values`, `length`.
- **grid**: `get(r, c)`, `set(r, c, v)`, `mark(r, c, mark)`, `keep(r, c, mark | null)`, `pointer(name, r | null, c)`.
- **linked**: `chain(values, row?)` creates linked nodes and returns their ids; `add(value, { row, col })` creates a single node; `value`, `setValue`, `next`, `setNext(id, id | null)`, `prev`, `setPrev`, `random`, `setRandom`, `move(id, { row, col })`, `remove`, `pointer(name, id | null)`, `mark`, `keep`. Use separate rows for separate lists (merging two lists, a dummy head).
- **tree**: `root`, `ids`, `add(value)` (a detached node, shown below the tree until attached), `setRoot`, `value`, `setValue`, `left`, `right`, `setLeft`, `setRight`, `children`, `addChild(parent, value, edgeLabel)` (n-ary), `child(parent, edgeLabel)`, `setLevelOrder(values)` (rebuilds and returns ids in level order), `remove(id)` (detaches a subtree), `pointer`, `mark`, `keep`.
- **graph**: `node(id, label?, { x, y }?)`, `edge(from, to, weight?)`, `removeEdge`, `hasEdge`, `badge(id, text | null)`, `pointer(name, id | null)`, `mark`, `keep`, `markEdge(from, to, mark)`, `keepEdge(from, to, mark | null)`, `nodes`. Ids may be numbers or strings.

### Patterns

- **Recursion:** write the recursive part as a helper generator and call it with `yield*`, returning its result; show a `v.stack('call stack')` with one entry per active call. See `invert-binary-tree/trace.ts` for the typing (`Generator<Frame, R, void>`, `import type { Frame, TreeHandle, Viz } from '@viz'`).
- **Backtracking:** show the current path as an array or stack, the results found so far as a map or array, and mark pruned branches `bad`.
- **DP:** a 1-D table is a `v.array`; a 2-D table is a `v.grid` with `rowLabels`/`colLabels` (characters of the strings, indices or amounts). Mark the cell being filled `active` and the cells it reads from `compare`.
- **Grids (islands, BFS):** `v.grid` with `keep(r, c, 'done')` for visited cells and a `v.queue` for the BFS frontier.
- **32-bit integers:** Java `int` overflows and `>>>`/`>>` semantics differ from JS numbers. Use `| 0`, `>>> 0`, `Math.imul` and `Math.trunc` so the trace returns exactly what Java returns, and avoid producing `-0`.
- **Floats:** results are compared with a 1e-5 tolerance.

Reference examples for each primitive: `min-stack` (design), `reverse-linked-list` (linked), `invert-binary-tree` (tree, recursion), `course-schedule` (graph), `trapping-rain-water` (bars), `valid-sudoku` (grid).

Marks have fixed meanings so every problem reads the same way:

| Mark | Meaning |
|---|---|
| `active` | What the algorithm is looking at right now. |
| `compare` | The other side of a comparison. |
| `found` | Part of the answer, or a successful check. |
| `done` | Already processed and no longer relevant. |
| `bad` | A violation: a duplicate, an invalid window, a failed check. |
| `muted` | Outside the current search space. |

## Project exercises (pair programming and bug squash)

A project exercise is a small multi-file Java codebase judged by JUnit 5 tests instead of input/output pairs (Python versions are pytest projects, see "Other languages"). The user edits several files in tabs, reads the tests, and Run and Submit report each test by name, grouped by test class. `content/problems/load-balancer/` (staged build) and `content/problems/basket-pricing/` (bug squash) are the examples.

```
content/problems/<slug>/
├── meta.json        { "kind": "project", "timeLimitMs": 5000, "files": [tab order] }
├── problem.md       the task and, for staged exercises, one section per stage
├── starter/         the files the user edits: stubs that throw, or buggy code
├── solution/        the same file names, finished or fixed: shown in "Solution"
├── tests/           read-only tests shown in the editor; Run runs them
├── hidden/          more tests that only Submit runs
├── hints.json       three hints, no visual
└── solution.md      how the reference works, and what to say in the round
```

- Files use the default package. File names must be unique across `starter/`, `tests/` and `hidden/`.
- Every `*Test.java` in `tests/` and `hidden/` is a test class. Other files there are helpers, such as a manual clock, and are shown read-only.
- Give each test class and test a `@DisplayName`. Classes are run in display-name order, so a staged exercise names them `Stage 1: …`, `Stage 2: …`. Tests run in the order they are written.
- `timeLimitMs` applies to each test. The whole run also stops after 20 seconds.
- A failure points at a line: in the user's file if the stack passes through it, otherwise at the assertion in a visible test. Hidden tests never point into their own source.
- Hidden tests must only check rules that `problem.md` states.
- No `tests.json`, `Solution.java` or `trace.ts`.

`verify` checks that the reference passes every test, visible and hidden, that the starter compiles and fails at least one test, and that `starter/` and `solution/` hold the same files. For a concurrency stage, also judge a deliberately unsafe version (the reference without its locks) a few times with `runner.jar judge` and make sure the stage catches it every time.

## Other languages

Practice judges Java, and Python, C# or TypeScript for the problems that have a version in that language. A problem is available in a language when its reference file for that language exists; Java is always available.

### What stays in Java

`Solution.java` stays the **oracle** for every language. Expected outputs, stress tests (`Generator.java`), custom checks (`Checker.java`), `tests.json` and `trace.ts` don't change. The judge runs the Java reference for the expected answer and calls the user's Python code through a small harness in the same sandbox, so a language version only adds files:

```
content/problems/<slug>/
├── solution.py                       Python reference: shown as the Python "Solution" and judged like a submission
└── approaches/<id>/solution.py       optional: Python version of an approach
```

`approaches/<id>/solution.py` is optional per approach. `verify` judges each one that exists against its `tle` / `oom` claim, exactly as for Java; in Python an out-of-memory failure is a `MemoryError`. The explanations stay shared, so a Python approach must use the same algorithm as its `Solution.java`.

### Naming

- The class is `Solution` (or the `className` / design class name from `meta.json`, unchanged).
- Methods are instance methods named in snake_case: insert `_` between a lower-case letter or digit and an upper-case letter, and before the last capital of an acronym that is followed by lower case, then lower-case everything. `containsDuplicate` → `contains_duplicate`, `isValidBST` → `is_valid_bst`, `topKFrequent` → `top_k_frequent`, `evalRPN` → `eval_rpn`, `combinationSum2` → `combination_sum2`, `getMin` → `get_min`.
- Parameters follow the same rule; a Python keyword gets a trailing `_` (`from` → `from_`). The judge passes arguments by position, so only the order matters.
- Design problems: the constructor is `__init__`, and every operation in a test's `ops` is called by its snake_case name.
- Node classes keep their Java names and fields: `ListNode(val, next)`, `TreeNode(val, left, right)`, `Node(val, next, random)` for `RandomNode` and `Node(val, neighbors)` for `GraphNode`. The judge provides them before the user's file runs, so don't define them.

### Types

| Java | Python |
|---|---|
| `int`, `long`, `Integer`, `Long` | `int` |
| `double`, `Double` | `float` |
| `boolean`, `Boolean` | `bool` |
| `char`, `Character`, `String` | `str` (a `char` is a one-letter string) |
| `T[]`, `List<T>` | `list[T]`, e.g. `int[][]` → `list[list[int]]`, `char[][]` → `list[list[str]]`, `List<List<String>>` → `list[list[str]]` |
| `ListNode`, `TreeNode`, `Node` | `ListNode \| None`, `TreeNode \| None`, `Node \| None` |
| `ListNode[]` | `list[ListNode \| None]` |
| `void` | `None` |

Answers are compared the same way as Java answers: a tuple or set returned for a list compares as a list, an `int` and a `float` compare with the 1e-5 tolerance, and a `None` node answer is reported as `[]`. Python ints never overflow, so a problem that depends on 32-bit wrap-around must state the rule and the Python reference must apply it.

### Writing solution.py

```python
class Solution:
    def two_sum(self, nums: list[int], target: int) -> list[int]:
        seen = {}
        for i, num in enumerate(nums):
            need = target - num
            if need in seen:
                return [seen[need], i]
            seen[num] = i
        return []
```

- The same algorithm as `Solution.java`, written as idiomatic Python: clear names, no comments, no printing.
- Import what you use (`from collections import Counter`). The judge also pre-imports `List Dict Set Tuple Optional`, the modules `collections heapq bisect math itertools functools`, and `deque defaultdict Counter lru_cache cache`, the way Java gets `java.util.*`, but the reference should read correctly on its own.
- The sandbox runs Python 3.14 with the standard library only. Recursion is not limited to 1,000 frames: the code runs on a 256 MB stack, like Java's.
- Python gets 3× the Java time: `timeLimitMs` and the stress-test limits are multiplied by the factor in the runner's `Language` enum (calibrated on the `lookups-and-counting` group: the Python references need at most 35 ms of their 3 s stress limit, and the O(n²) brute forces still time out).

### Project exercises in Python

A Python project lives in `python/` next to the Java one: `python/starter/`, `python/solution/`, `python/tests/` and `python/hidden/`, plus an optional `python/problem.md` when the statement names Java files, types or methods. `content/problems/load-balancer/python/` is the example. Any problem, function or project, may also put its own `problem.md`, `solution.md` or `hints.json` in `<language>/`; Practice shows that file to people using the language and the shared one to everyone else.

- Tests are pytest. Every `test_*.py` in `tests/` and `hidden/` is a test file; other `.py` files there are helpers (shown read-only). User files, tests and helpers import each other by module name.
- A test class `TestSomething` is a group: its docstring is the group title (`"""Stage 1: round robin"""`), and groups run in title order. A test's docstring is its label; without one, the label is the function name without `test_` and with spaces for underscores. Tests run in the order they are written.
- An `assert`, `pytest.raises` or `pytest.fail` failure is a wrong answer, a test over `timeLimitMs` × 3 is a time-out, and any other exception is a runtime error. The whole run stops after 20 seconds.
- Only files named like `name.py` are copied into the sandbox, so keep fixtures inside the test files (no `conftest.py`).
- **Concurrency.** Python's global interpreter lock hides most races: `x += 1` on a list item or a field can't be interrupted, so an unsafe version often passes plain thread tests. Make the threads switch *inside* the critical section, for example with objects whose attribute reads sometimes call `time.sleep(0)` (see `load-balancer/python/tests/test_stage4_concurrency.py`), then judge the solution without its lock several times and make sure the stage catches it every time.

### C# versions

A C# version follows the same rules as Python with its own files: `Solution.cs` next to `Solution.java`, `approaches/<id>/Solution.cs` (optional per approach, same algorithm as the Java one, judged against the same `tle` / `oom` claim; in C# an out-of-memory failure is an `OutOfMemoryException`), and a project in `csharp/`.

**Naming.** The class is `public class Solution` (or the `className` / design class name, unchanged). Methods are the Java names with the first letter upper-cased and nothing else changed: `twoSum` → `TwoSum`, `isValidBST` → `IsValidBST`, `evalRPN` → `EvalRPN`, `getMin` → `GetMin`. Design operations are called by the same rule, and the constructor is the class constructor. Parameters keep their Java names; a C# keyword gets `@` (`string` → `@string`). The judge passes arguments by position. Instance and static methods both work.

**Types.**

| Java | C# |
|---|---|
| `int`, `Integer` / `long`, `Long` | `int` / `long` |
| `double`, `Double` | `double` |
| `boolean`, `Boolean` | `bool` |
| `char`, `Character` / `String` | `char` / `string` |
| `T[]` | `T[]`, e.g. `char[][]`, `string[]` |
| `List<T>` | `IList<T>`, e.g. `List<List<String>>` → `IList<IList<string>>` |
| `ListNode`, `TreeNode`, `Node` | the same names |
| `void` / `Object` | `void` / `object` |

The judge builds each argument for the parameter type the method actually declares, so `List<int>`, `IEnumerable<int>` or `int[]` all accept a JSON array. Any array or `IEnumerable` answer is read as a list, a `char` as a one-letter string, a `null` node answer as `[]`, and numbers compare with the usual 1e-5 tolerance. `int` arithmetic wraps on overflow exactly like Java's (C# is unchecked by default), so 32-bit problems need no special rule.

**What the judge provides.** Starter code has no `using` lines: the judge adds global usings for `System`, `System.Collections.Generic`, `System.Linq`, `System.Text`, `System.Threading` and `System.Threading.Tasks`. Anything else needs a `using` in the file (`using System.Numerics;`). The node classes come from the judge with public lower-case fields, as the starter comment shows: `ListNode(val, next)`, `TreeNode(val, left, right)`, `Node(val, next, random)` for `RandomNode` and `Node(val, neighbors)` with `IList<Node> neighbors` for `GraphNode`; every constructor parameter after `val` is optional. A file that declares its own `ListNode` (or `TreeNode`, `Node`) uses that one instead.

**Runtime.** .NET 10 and C# 14. The code is compiled in memory with optimizations on; when it throws, the judge re-runs that one test on an unoptimized build so the reported line is exact. Each test runs on a thread with a 256 MB stack, so recursion 100,000 levels deep is fine; endless recursion is reported as recursion that went too deep. The heap is capped at 1 GB. String comparison and sorting are ordinal, like Java's `compareTo`, because the sandbox runs without culture data.

**Time.** C# gets 1.5× the Java time (the factor in the runner's `Language` enum). Calibrated on the `lookups-and-counting` group: on the stress inputs the C# references took 3–13 ms, 0.25–0.95× what the Java reference took, against a 1.5 s stress limit, while the O(n²) brute forces need 2.5 s on the cheapest stress input and 10–67 s on each problem's largest, so they still time out.

**Writing Solution.cs.** The same algorithm as `Solution.java`, as idiomatic C#: clear names, collection expressions where they read well, no comments, no printing. Keep the starter's brace style (opening brace on the same line) so the reference reads like the code the user starts from.

```csharp
public class Solution {
    public int[] TwoSum(int[] nums, int target) {
        var seen = new Dictionary<int, int>();
        for (int i = 0; i < nums.Length; i++) {
            int need = target - nums[i];
            if (seen.TryGetValue(need, out int j)) {
                return [j, i];
            }
            seen[nums[i]] = i;
        }
        return [];
    }
}
```

### Project exercises in C#

A C# project lives in `csharp/`: `csharp/starter/`, `csharp/solution/`, `csharp/tests/` and `csharp/hidden/`, plus `csharp/problem.md`, `csharp/solution.md` and `csharp/hints.json` when the shared ones name Java types or methods. `content/problems/load-balancer/csharp/` is the example.

- Only files named like `Name.cs` are copied into the sandbox; there is no `.csproj`. The judge compiles every file into one assembly with the global usings above, so files see each other's public types. Test files add `using Xunit;` (and `using System.ComponentModel;` for group titles).
- Tests are xUnit: `[Fact]`, and `[Theory]` with `[InlineData]` or `[MemberData]`; each theory row is its own test. Only classes in `tests/` and `hidden/` are run. A test class is a group: `[DisplayName("Stage 1: round robin")]` from `System.ComponentModel` gives its title (otherwise the class name), and groups run in title order. A test's label is `[Fact(DisplayName = "…")]`; without one it is the method name split into lower-case words (`HandsOutInListOrder` → "hands out in list order"), and theory rows add their arguments. Tests run in the order they are written. xUnit builds a new instance of the class for every test, so fields set up in the constructor or field initialisers are fresh each time.
- An xUnit assertion failure (`Assert.Equal`, `Assert.Throws`, …) is a wrong answer, a test over `timeLimitMs` × 1.5 is a time-out (that test is abandoned and the rest still run), and any other exception is a runtime error pointing at the user's file when the stack passes through it. The whole run stops after 20 seconds.
- Compare dictionaries as `SortedDictionary` on both sides so a failure message lists them in the same order (see `Picks.Shares` in the load balancer tests).
- **Concurrency.** .NET threads really run in parallel, so an unsafe version fails plain thread tests without tricks. Start the callers together (a `Barrier`) on `TaskCreationOptions.LongRunning` tasks and wait with `Task.WaitAll`, so an exception inside a caller fails the test instead of crashing the run. Then judge the solution without its lock several times and make sure the stage catches it every time.

### TypeScript

TypeScript follows the same model: `solution.ts` next to `Solution.java`, `approaches/<id>/solution.ts` per approach, and a project port in `typescript/`. Out-of-memory failures report `JavaScript heap out of memory`.

**Naming.** The class and every method keep their Java names (`class Solution`, `twoSum`, `getMin`); parameters too, with a trailing `_` on a reserved word (`function` → `function_`). Design problems use `constructor(...)` and call every operation in `ops` by its Java name. Don't `export` the class (the judge accepts it if you do). Node classes are global and must not be declared: `ListNode` (`val`, `next`), `TreeNode` (`val`, `left`, `right`), and `Node` with `val, next, random` for `RandomNode` or `val, neighbors` for `GraphNode`, each built with `new ListNode(val)`; they exist only when `supportClasses` lists them.

| Java | TypeScript |
|---|---|
| `int`, `long`, `double` and their boxes | `number` |
| `boolean`, `Boolean` | `boolean` |
| `char`, `Character`, `String` | `string` (a `char` is a one-letter string) |
| `T[]`, `List<T>` | `T[]`, e.g. `int[][]` → `number[][]`, `List<List<String>>` → `string[][]` |
| `ListNode`, `TreeNode`, `Node` | `ListNode \| null`, `TreeNode \| null`, `Node \| null` |
| `ListNode[]` | `Array<ListNode \| null>` |
| `void` | `void` |

**Numbers.** Every number is a double. Integers are exact up to 2⁵³ − 1, which covers `int` and the `long` values the problems use; an answer may also be a `bigint`, which the judge writes out exactly (beyond 2⁵³ a `number` can't be). Answers compare like Java's: a whole-number answer must match exactly, a fraction within 1e-5. There is no 32-bit wrap-around, so a problem that depends on `int` overflow must state the rule and the TypeScript reference must apply it (`| 0`, `Math.imul`). `NaN` and `±Infinity` answers are sent as Java writes them.

**Writing solution.ts.**

```ts
class Solution {
    twoSum(nums: number[], target: number): number[] {
        const seen = new Map<number, number>();
        for (let i = 0; i < nums.length; i++) {
            const at = seen.get(target - nums[i]);
            if (at !== undefined) {
                return [at, i];
            }
            seen.set(nums[i], i);
        }
        return [];
    }
}
```

- The same algorithm as `Solution.java`, in idiomatic TypeScript: `Map` and `Set` for hash tables, `sort((a, b) => a - b)` for numbers (the default sort compares strings), no comments, no printing. There is no built-in heap; write a small one next to the class (see `top-k-frequent-elements/approaches/min-heap/solution.ts`).
- The file is type-checked by the TypeScript 7 compiler with `strict` on, the way an interviewer's editor would, so a type error is a `compile_error` on its line and column. Only "a function must return a value" is ignored, so the empty starter compiles and fails its tests instead. The library is ES2025 with `console`, timers, `structuredClone` and `performance.now()`; there are no imports and no Node.js modules.
- It runs on the current Node.js LTS in a worker thread with a 256 MB stack (recursion of a million frames works) and a 1 GB heap. A runtime error points at the line in `solution.ts`, through source maps.
- TypeScript gets 1.5× the Java time (`Language` enum). Calibrated on `lookups-and-counting`: the TypeScript references need under 45 ms of a stress limit of at least 1.5 s and the slowest accepted approach under 85 ms, while the O(n²) brute forces still time out. At 2× the two-sum brute force passed its 100,000-element stress test, which Java's does not.

### Project exercises in TypeScript

A TypeScript project lives in `typescript/`: `typescript/starter/`, `typescript/solution/`, `typescript/tests/` and `typescript/hidden/`, plus `typescript/problem.md`, `typescript/solution.md` or `typescript/hints.json` where the shared ones name Java types, methods or threads. `content/problems/load-balancer/typescript/` is the example.

- All `.ts` files are copied into one folder, so they import each other as `./name` without an extension, and each file exports what the others use. Name files in kebab case (`load-balancer.ts`); tests are `*.test.ts`, any other file in `tests/` or `hidden/` is a helper.
- Tests use Node's own runner: `import { describe, it, beforeEach } from "node:test"` and `import assert from "node:assert/strict"`. Import the named functions, not the default `test`, and don't nest `t.test()` subtests: the judge follows tests by the order they are registered.
- The outermost `describe` title is the group; files run in name order, visible tests before hidden ones, so a staged exercise names files `stage1-…`, `stage2-…`. Nested `describe` titles and the test name form the label.
- A failed `assert` is a wrong answer, any other error a runtime error, and a test over `timeLimitMs` × 1.5 a time-out, whether its promise never settles or a loop never gives control back; the other tests still run. A file that fails to load is a `compile_error`. The whole run stops after 20 seconds.
- **Concurrency.** Node.js runs one thread, so a method without `await` is atomic and thread-race stages don't carry over. Rethink them around what runs while code waits: interleaved async callers, slow promises answered out of order, failures inside `Promise.all`. Drive the order from the test with promises the test settles itself (see `load-balancer/typescript/tests/probe.ts`), so the stage fails a wrong solution every time, then judge broken versions of the reference several times to prove it.

### Checking a language version

```bash
./trace.sh verify <slug>                      # Java on this machine, Python, C# and TypeScript inside their trace-runner-<language> images
./trace.sh check <slug> /tmp/slow_solution.py # judge one Python file in the sandbox; expect time_limit on a stress test
./trace.sh check <slug> /tmp/SlowSolution.cs  # the same for a C# file, in trace-runner-csharp
./trace.sh check <slug> /tmp/slow-solution.ts # the same for a TypeScript file, in trace-runner-typescript
```

The other languages need Docker; `./trace.sh docker` builds every sandbox image.

## Checking your work

From the repository root:

```bash
java -jar runner/build/libs/runner.jar verify content/problems/<slug> --fill   # reference vs examples, fills hidden outputs, runs stress tests
cd frontend && SLUG=<slug> npx vitest run                                     # trace vs every expected output, hints, frame counts
cd frontend && npx tsc --noEmit                                               # trace types
```

All three must pass. `./trace.sh verify <slug>` runs the first two for Java, and verifies every other language version of the problem inside that language's sandbox image (this part needs Docker).

To prove a Generator really separates complexities, write a deliberately slow solution somewhere outside the repository and judge it against the problem's full test set (examples, hidden tests and stress tests) with the real reference:

```bash
java -jar runner/build/libs/runner.jar check content/problems/<slug> /tmp/SlowSolution.java   # expect time_limit on a stress test
```

`verify` can't do this, because it uses `Solution.java` as both the reference and the submission.

TypeScript tip: inside a loop, `const insight = !labelled && …; labelled ||= insight;` triggers error TS7022 (circular type inference). Annotate it: `const insight: boolean = …`.

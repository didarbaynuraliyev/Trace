# Writing a problem

Every problem lives in `content/problems/<slug>/`, where `<slug>` matches `content/roadmap.json` (it is also the LeetCode URL slug). A problem shows up in the app as soon as `meta.json` and `Solution.java` exist, so add all files before you consider it done.

`content/problems/two-sum/` is the reference example. Copy its shape.

```
content/problems/<slug>/
├── meta.json        judge settings: signature, comparison mode, complexity
├── problem.md       statement in our own words (no examples, they come from tests.json)
├── tests.json       examples (shown to the user) and hidden tests
├── Solution.java    reference solution: the oracle for expected outputs and the code shown in "Solution"
├── Generator.java   optional: large random inputs that separate good from bad complexity
├── hints.json       exactly three graduated hints, the second one visual
├── solution.md      write-up: intuition, brute force, optimal, complexity, pitfalls
└── trace.ts         step-by-step animation of Solution.java
```

Never copy LeetCode or NeetCode text, examples or code. Write statements, examples, hints and solutions yourself.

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

- **Types** the judge can convert: `int long double boolean char String`, their boxed forms, any array of those (`int[]`, `char[][]`, `String[]`), `List<...>` of any of those (`List<List<Integer>>`), `ListNode`, `TreeNode`. JSON shapes: arrays are JSON arrays, `char` is a one-letter string, `ListNode`/`TreeNode` use LeetCode's level-order arrays (`[1,null,2]`).
- **compare**: `exact` (default), `unordered` (top-level order doesn't matter, e.g. Top K), `unordered-deep` (order doesn't matter at any level, e.g. Group Anagrams, 3Sum). Floating point numbers always compare with a 1e-5 tolerance.
- **kind**: omit for normal problems. For encode/decode problems use `"kind": "roundtrip"` plus `"roundtrip": { "signature": { ...decode method... } }`. The judge calls `decode(encode(input))` on two separate instances and expects the original first argument back.
- **supportClasses**: `["ListNode"]` or `["TreeNode"]` when the signature uses them.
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
| `v.frame(line, note, label?)` | Takes the snapshot. Yield its result. |

Handles return themselves, so calls chain: `arr.pointer('l', l).pointer('r', r).range(l, r)`.

- **array**: `get(i)`, `set(i, v)`, `setAll(values)`, `push(v)`, `pop()`, `swap(i, j)`, `pointer(name, i | null)` (an arrow under the cell; `null` removes it), `mark(i | i[], mark)` (for the next frame only), `keep(i | i[], mark | null)` (stays until changed), `range(lo, hi)` / `range(null)` (shaded inclusive window), `fill(i, level)` (bars only: water drawn up to `level`).
- **map**: `get`, `has`, `set`, `delete`, `clear`, `size`, `keys`, `entries`, `mark(key, mark)`, `keep(key, mark | null)`.

A `null` array cell renders as an empty slot, which is useful for result arrays that fill up over time. `fill(i, 0)` removes water from a bar. A one-frame `mark` shows over a lasting `keep`. JavaScript can produce `-0` (for example `0 * -1`), which the content test treats as different from `0`; normalize with `x || 0` when you multiply.
- **set**: `has`, `add`, `delete`, `clear`, `size`, `values`, `mark(value, mark)`, `keep(value, mark | null)`.
- **vars**: `get(name)`, `set(name, value)`, `mark(name, mark)`.
- **stack/queue**: `push` (stack: on top, queue: at the back), `pop` (stack top), `shift` (queue front), `peek` (stack top / queue front), `peekEnd`, `popBack`, `unshift` (deque use), `mark(index, mark)`; `values`, `length`.
- **grid**: `get(r, c)`, `set(r, c, v)`, `mark(r, c, mark)`, `keep(r, c, mark | null)`, `pointer(name, r | null, c)`.

Marks have fixed meanings so every problem reads the same way:

| Mark | Meaning |
|---|---|
| `active` | What the algorithm is looking at right now. |
| `compare` | The other side of a comparison. |
| `found` | Part of the answer, or a successful check. |
| `done` | Already processed and no longer relevant. |
| `bad` | A violation: a duplicate, an invalid window, a failed check. |
| `muted` | Outside the current search space. |

## Checking your work

From the repository root:

```bash
java -jar runner/build/libs/runner.jar verify content/problems/<slug> --fill   # reference vs examples, fills hidden outputs, runs stress tests
cd frontend && SLUG=<slug> npx vitest run                                     # trace vs every expected output, hints, frame counts
cd frontend && npx tsc --noEmit                                               # trace types
```

All three must pass.

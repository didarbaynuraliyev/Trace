# Handoff: ranked approaches for the remaining problems

You are continuing work on **Trace**, a local practice app for the NeetCode 150. Each problem has a Java judge, step-by-step animations and hints. 26 of the 150 problems already compare several solutions ("approaches"): every alternative has its own Java code, animation and write-up, and one approach is marked **Best** with the reason it wins. Your job is to bring the remaining 124 problems up to the same standard, following the exact format and quality bar below.

Read this whole file before writing anything. Then read `content/CONTENT_GUIDE.md`, the authoring guide for problems. This file only adds to it.

---

## 1. Ground rules

- **Work on `master` only.** Don't create branches or git worktrees and don't open pull requests. The repository owner asked for this explicitly.
- **Commit after each roadmap section** (for example "Two Pointers"), once every check in §8 passes. Use a plain imperative subject line ("Add ranked approaches to the Two Pointers problems"), then a short body. **Never add `Co-Authored-By` lines.** Push to `origin master` if you have push access.
- **Never edit `tests.json` or `Generator.java`** to make a claim come true. If the judge disagrees with your plan, change the claim, not the tests.
- **Don't change the app code** (`runner/`, `backend/`, `frontend/`) unless something is genuinely broken. The infrastructure for approaches is finished (§3). If you do change it, run every test in §8 and explain why in the commit message.
- **Never commit secrets** and never touch `.env` files. There aren't any, so keep it that way.
- **Be honest in every claim.** A verdict saying "Times out" or "Out of memory" must be proven by the judge (§6). A "Best" badge must be defensible (§5).

---

## 2. Project in one picture

```
 content/problems/<slug>/                     frontend (React + Vite)
 ├── meta.json      ── best + approaches ──▶  Solution tab:
 ├── Solution.java  (best approach)            ┌ comparison table ─────────┐
 ├── trace.ts       (its animation)            │ approach │ time │ space │ ✓ │
 ├── solution.md    (its write-up)             └───────────────────────────┘
 ├── hints.json · problem.md · tests.json      click a row ─▶ its animation,
 ├── Generator.java (stress tests, optional)   code, "why it isn't the best"
 └── approaches/<id>/
     ├── Solution.java ─┐                      roadmap row: "3 approaches" chip
     ├── trace.ts       │ runner.jar verify
     └── explanation.md │ (judges every approach
                        ▼  with the app's limits)
                  passes / fails the claim
```

- `runner/` is a Java 21 judge packaged as `runner/build/libs/runner.jar`.
- `backend/` is Spring Boot. It reads `content/` and serves the API.
- `frontend/` is React. Animations come from each `trace.ts`, loaded by the problem's slug.
- Start the app with `./trace.sh` (http://127.0.0.1:8080). It rebuilds automatically when sources are newer than the build. For hot reload while writing animations, use `./trace.sh dev` (http://localhost:5173).
- Tooling: Java 21 (`/usr/libexec/java_home -v 21`) and Node 20. After cloning, run `./trace.sh build` once so `runner/build/libs/runner.jar` exists.

---

## 3. The format, exactly

### 3.1 Files per problem

```
content/problems/<slug>/
  meta.json                 add "best" and "approaches" (below)
  solution.md               remove its "## Brute force" section; slower ideas now live in approaches/
  Solution.java, trace.ts   unchanged, unless you swap the best approach (§5)
  approaches/<id>/
    Solution.java           complete, correct solution with the same signature as the main one
    trace.ts                its own animation, synced to THIS Solution.java
    explanation.md          ## How it works / ## Complexity / ## Compared with the best approach
```

Approach ids are lowercase kebab-case (`brute-force`, `sort-two-pointers`, `min-heap`). The folder name must equal the id.

### 3.2 `meta.json` additions

Append these two keys after the existing ones and keep everything else unchanged:

```json
"best": {
  "title": "One-pass hash map",
  "why": "It does the least work: one pass with an O(1) average lookup per number, and no sorting or index bookkeeping. Brute force re-scans the array for every number and times out; sorting is accepted but adds a log n factor and extra code to remember original positions."
},
"approaches": [
  {
    "id": "brute-force",
    "title": "Brute force: check every pair",
    "time": "O(n²)",
    "space": "O(1)",
    "tle": true,
    "verdict": "It checks all n·(n − 1)/2 pairs, about 4.5·10¹⁰ at n = 3·10⁵, because every number re-scans everything after it."
  },
  {
    "id": "sort-two-pointers",
    "title": "Sort indices + two pointers",
    "time": "O(n log n)",
    "space": "O(n)",
    "tle": false,
    "verdict": "Accepted, but the sort adds a log n factor and you must sort indices rather than values to keep the original positions. It shines on Two Sum II, where the input is already sorted."
  }
]
```

| Field | Rule |
|---|---|
| `best.title` | A short name for the top-level approach, at most about 40 characters. It appears in the comparison table. |
| `best.why` | One to three sentences on why it beats **every** alternative listed. Name the alternatives' costs. |
| `approaches` | Ordered from simplest or weakest to strongest. The UI appends Best as the last row. |
| `title` | At most about 45 characters, and it should name the idea: "Brute force: check every pair", "Min-heap of size k". |
| `time` / `space` | The same notation as `meta.complexity` and `problem.md` (`O(n log n)`, `O(n · k)`, `O(1) extra`). |
| `tle` | `true` only if the judge proves a time-out (§6). |
| `oom` | `true` only if the judge proves an out-of-memory error (§6). Leave it out otherwise. Never set both `tle` and `oom`. |
| `verdict` | One or two sentences on **why it isn't the best**, with a concrete number at the problem's limits when you can ("about 4·10¹⁰ multiplications at n = 2·10⁵"). |

Edit JSON with a script so formatting stays stable: 2-space indent, real UTF-8 characters (`²`, `·`, `−`, `→`), and a trailing newline.

```bash
python3 - <<'EOF'
import json; from pathlib import Path
p = Path('content/problems/<slug>/meta.json')
m = json.loads(p.read_text())
m['best'] = {...}; m['approaches'] = [...]
p.write_text(json.dumps(m, indent=2, ensure_ascii=False) + "\n")
EOF
```

### 3.3 `explanation.md` template

```markdown
## How it works

Two to five short sentences or a numbered list of steps. Name the variables the code uses.

## Complexity

- **Time:** O(…). One clause on where it comes from, with a number at the limits if it helps.
- **Space:** O(…). What takes the memory.

## Compared with the best approach

One short paragraph: what it costs compared with the best approach, and when it would still be a fine choice (a follow-up, a stream, a small alphabet, an interview warm-up).
```

### 3.4 `solution.md` (the best approach)

The sections are: `## Intuition`, `## <name of the best approach>`, `## Complexity`, `## Pitfalls`. Delete the old `## Brute force…` section. If it held a useful insight that the new brute-force `explanation.md` doesn't cover, move the insight there. Don't leave a claim in `solution.md` that contradicts an approach's write-up.

---

## 4. Writing an approach

### 4.1 `Solution.java`

- Use the same class name, method signature and design shape as the main `Solution.java`. For design problems that means the same constructor and methods.
- **No imports.** The judge prepends `import java.util.*; import java.util.function.*; import java.util.stream.*;` on the same line 1, so line numbers stay exactly as you write them.
- **No comments.**
- Support classes (`ListNode`, `TreeNode`, `Node` with `random` or `neighbors`) are provided by the runner. Use them, and never declare them yourself.
- Recursion is fine: user code runs with a 256 MB thread stack, so a recursion depth of 10⁵ works.
- The code must be **correct on every test**, including hidden and stress tests. A slow approach must still give right answers until it runs out of time or memory.

### 4.2 `trace.ts`: the animation

Read "trace.ts", "Viz API", "Patterns" and the marks table in `content/CONTENT_GUIDE.md`. The essentials:

```ts
import type { TraceFn } from '@viz';

const trace: TraceFn<{ nums: number[]; target: number }> = function* ({ nums, target }, v) {
  const arr = v.array('nums', nums);      // create structures in on-screen order
  const vars = v.vars();
  vars.set('checks', 0);
  yield v.frame(3, 'Why this step happens, in one short sentence.');
  // ... follow Solution.java exactly ...
  return answer;                          // must equal the judge's expected output
};

export default trace;
```

- **Follow its own `Solution.java` line by line.** `v.frame(line, note, label?)` highlights `line`, a 1-based line in this approach's `Solution.java`. Use the same order of operations and the same return value.
- **Use `import type` only.** The input is a deep copy, so mutating it is fine.
- **Frames:** aim for 15–120 per example. The content test requires more than 1 and at most 400 per example. **Big custom inputs are handled by the framework:** after 2,500 frames (or 3 million snapshot cells) `v.frame` stops taking snapshots, `runTrace` keeps running to the real answer and shows the true last state with a "Skipped N steps" note, and any run that passes 4 s stops with a "too big to animate in full" note. So you don't need your own frame cap for speed. What you must avoid is **expensive work done for frames nobody sees**: build long notes lazily (pass a function, or check a budget first), as `longest-increasing-path-in-a-matrix/trace.ts` does. Otherwise one note per step can make a big input quadratic.
- **Make the cost visible.** For slow approaches, keep a running counter in `v.vars()` ("checks", "comparisons", "calls", "relaxations") and mark wasted work `bad`. The learner should *see* why it loses.
- **Notes explain why, not just what.** Write "9 + 1 = 10, not 7", not "compare".
- **Marks have fixed meanings:** `active` is what's being looked at now, `compare` is the other side of a comparison, `found` is part of the answer, `done` is processed, `bad` is a violation or wasted work, `muted` is outside the search space.
- **Java semantics:** use `| 0` and `Math.imul` for `int` overflow, avoid `-0`, and remember floats compare with 1e-5 tolerance. When the trace depends on Java's iteration order (for example `HashSet`), copy that order. See `implement-trie-prefix-tree/approaches/word-set-scan/trace.ts`.
- **TypeScript gotcha:** inside a loop, `const insight = !labelled && …; labelled ||= insight;` triggers TS7022. Annotate it: `const insight: boolean = …`.

**Reference animations to copy from:**

| Shape or technique | Look at |
|---|---|
| Simple array or hash map | `two-sum/approaches/*` |
| Brute force with a counter | `product-of-array-except-self/approaches/brute-force` |
| Strings as characters | `valid-palindrome/approaches/clean-and-reverse` |
| Grid | `valid-sudoku/approaches/*`, `rotting-oranges/approaches/simulate-each-minute` |
| Linked list (incl. cycles) | `linked-list-cycle/approaches/hash-set`, `reverse-linked-list/trace.ts` |
| Tree + recursion with a call stack | `diameter-of-binary-tree/approaches/height-at-every-node`, `invert-binary-tree/trace.ts` |
| Graph | `network-delay-time/approaches/*`, `course-schedule/approaches/*` |
| Frame budget for big custom inputs | `walls-and-gates/approaches/search-from-each-room` |
| Design problem (ops/args) | `kth-largest-element-in-a-stream/approaches/*`, `implement-trie-prefix-tree/approaches/*` |
| Roundtrip (encode/decode) | `encode-and-decode-strings/approaches/escape-delimiter` |
| Plain recursion vs memo | `house-robber/approaches/*`, `longest-common-subsequence/approaches/*` |
| Backtracking on a board | `n-queens/approaches/*` |
| Swapped best approach | `group-anagrams` (count key), `longest-common-subsequence` (rolling row) |

---

## 5. Choosing the best approach (and when to swap)

**Best** means the strongest complexity, and the one you'd recommend in an interview.

1. If every alternative you add is genuinely weaker (more time, or the same time and more space), keep the current top-level solution as Best.
2. If an alternative **strictly beats** the current top-level solution (less time, or the same time and less space, at similar clarity), **swap them**:
   - Make the stronger one the new top-level `Solution.java`, `trace.ts` and `solution.md`.
   - Update `meta.json` `pattern` and `complexity`.
   - Move the old top-level solution into `approaches/<id>/` (its `Solution.java` and `trace.ts` can move unchanged), and write its `explanation.md`.
   - **Check `hints.json`:** the visual hint's `visual.until` label must exist as a frame label in the **new** main trace, and hint texts (especially hint 3, "The approach") must describe the new best approach. Keep exactly 3 hints, with the 2nd one visual.
   - Examples: `group-anagrams` (sorted key replaced by a count key, O(n·k log k) → O(n·k)) and `longest-common-subsequence` (2-D table replaced by one rolling row, O(m·n) → O(min(m, n)) space).
3. **Ties** (same time and space): keep the current Best only if `best.why` gives a real reason, such as fewer passes, no overflow reasoning, or it generalizes to the harder variant. Precedent: `missing-number` keeps XOR over the Gauss sum because XOR can't overflow.
4. **Pedagogy exceptions are allowed but must be stated.** `daily-temperatures` keeps the monotonic stack as Best because it's the Stack section's pattern, even though a lesser-known "jump along answer[]" trick also runs in O(n) with O(1) extra space. Its `best.why` doesn't claim least memory. If you make an exception like this, never let `best.why` claim something false.
5. Don't add an alternative just to have one. If no instructive alternative exists, leave the problem without approaches and list it in your report (see "skip ok" in §10).

---

## 6. How claims are proven (`tle`, `oom`, accepted)

`runner.jar verify` first checks the reference against every test. Then it judges each approach in a **separate JVM with the app's own limits**: `-Xmx1g -XX:+UseG1GC -XX:ActiveProcessorCount=2`. So what it proves is what a user would see in the app. In submit mode the judge stops at the first failing test.

| Claim in meta | What verify requires | Log line when it holds |
|---|---|---|
| neither `tle` nor `oom` | status `accepted` on every example, hidden and stress test | `<slug>/<id>: accepted, as its verdict says` |
| `"tle": true` | every earlier test passed, then `time_limit` on a hidden or stress test (not an example) | `…: correct but times out on large input, as its verdict says` |
| `"oom": true` | every earlier test passed, then `runtime_error` with `OutOfMemoryError` on a non-example test | `…: correct but runs out of memory on large input, as its verdict says` |

- Stress tests come from `Generator.java`. Their time limit is `max(1000 ms, 10 × reference time + 500 ms)`. Hidden tests use `meta.timeLimitMs`.
- **No `Generator.java` means no stress tests.** Then a slow approach is almost always accepted, so set `tle: false` and write the verdict honestly. For example, `valid-sudoku`'s brute force says "Accepted only because the board is fixed at 9 × 9…", and `group-anagrams` simply has no brute force. §10 marks which problems have a generator.
- If an approach you expected to time out is accepted, set `tle: false`, rewrite the verdict to explain the real cost, and mention it in your report. If an approach you expected to pass times out or crashes, fix the code or drop the approach.
- Memory: the judge gives solutions 1 GB. Example: Floyd–Warshall on `network-delay-time` needs a 1.6 GB table, so it's `oom`, not `tle`.
- Small margins are fragile. If an accepted approach runs within about 3× of its limit (use `check`, below, to see timings), say so in your report. Known case: `kth-largest-element-in-a-stream/sorted-insert` runs about 370 ms against a 1 s limit.

Exploring timings before you write the claim:

```bash
java -jar runner/build/libs/runner.jar check content/problems/<slug> path/to/Solution.java   # per-test status and ms
```

`check` uses the same app-like JVM as `verify`.

---

## 7. Workflow for one problem

1. Read the problem's `problem.md` (constraints), `meta.json`, `Solution.java`, `trace.ts`, `solution.md`, `hints.json`, and whether it has a `Generator.java`.
2. Pick 1–3 alternatives (§10 has suggestions). Decide whether any beats the current best (§5).
3. Write each `approaches/<id>/Solution.java`, then judge it alone with `check` to learn its real verdict.
4. Write each `trace.ts` and `explanation.md`.
5. Update `meta.json` (`best`, `approaches`) and `solution.md`. If you swapped the best, also update the main files and `hints.json`.
6. Run the per-problem checks:
   ```bash
   java -jar runner/build/libs/runner.jar verify content/problems/<slug>     # one log line per approach, exit code 0
   cd frontend && SLUG=<slug> npx vitest run src/viz/content.test.ts         # traces, files, verdict fields, hints
   cd frontend && npx tsc --noEmit                                           # types for every trace
   ```
7. Look at it in the app: run `./trace.sh dev`, open `/p/<slug>?tab=solution`, click **Show the solution**, select each row, and step through an example. The animation should make the approach's cost obvious.

What the content test checks for approaches:
- `best.title` and `best.why` exist.
- Each approach has `title`, `time`, `space`, `verdict`, a `trace.ts`, `Solution.java` and `explanation.md`, and not both `tle` and `oom`.
- Each approach's trace returns the expected answer on **every example**, within 2–400 frames, with valid line numbers.
- Every `approaches/<id>/` folder is listed in its `meta.json`.

---

## 8. Before each commit (once per section)

```bash
./trace.sh verify                       # every problem: reference + approaches + all content tests (takes a while)
cd frontend && npx tsc --noEmit && npx vitest run
./gradlew test                          # only needed if Java code changed
```

All of it must pass. Then commit on `master` and push.

If several agents work in parallel:
- Give each agent its own problem folders.
- Have them use the prebuilt jar (`java -jar runner/build/libs/runner.jar …`) instead of `./trace.sh verify` or gradle, because concurrent Gradle builds fight over locks.
- The shared test "approach folders belong to an approach listed in meta.json" can fail briefly while another agent's folder is half-written. Re-run it before worrying.

---

## 9. Lessons from the first 26 problems

- **The judge is the source of truth.** Several planned "times out" claims turned out to be "accepted" (no generator, or a generator that only produces easy inputs). Always run `check` before writing the verdict.
- **Verify under the app's limits.** Floyd–Warshall was first "proven" to time out under a 6 GB heap. In the app it runs out of memory. That's why verify now uses a child JVM with `-Xmx1g`.
- **Swap when something truly dominates.** This happened twice (Group Anagrams, LCS). In both cases hints 2 and 3 were rewritten and the visual hint's `until` label was kept.
- **Sorting animations:** for short example lists, Java's sort really is an insertion sort (TimSort uses binary insertion sort below 32 elements), so animating line `list.sort(...)` as insertions is honest. Say so in the note, and give the d·log d estimate.
- **Plain recursion blows up the frame budget.** Show repeated subcalls as one frame with an exact count of redone calls (see `house-robber/approaches/plain-recursion`) so frames stay linear while the counter stays exact.
- **Tiny examples give tiny traces.** Fewer than 15 frames is fine when the example is tiny. Don't pad with filler frames.
- **Write verdict numbers at the problem's own limits** from `problem.md`, not LeetCode's. Many limits here are raised above LeetCode's.
- **Remove contradictions.** One old `solution.md` claimed an `int` sum "never leaves the int range". It wraps, and only happens to give the right answer. The claim was deleted when the Gauss-sum approach got its own write-up.
- **Deep recursion in animations:** nested `yield*` generators overflow the browser's JavaScript stack somewhere between 2,000 and 5,000 levels, but legal custom inputs can recurse 10⁴ deep. Recursive traces need a depth cap (for example 1,000 calls) plus a frame budget. Past either limit, finish the work without frames, using a precomputed table or an explicit-stack simulation, so the answer and counters stay exact. See `coin-change/approaches/memoized-recursion` and `longest-increasing-subsequence/approaches/plain-recursion`.
- **Custom-checker problems** (`"compare": "custom"`, for example `course-schedule-ii` and `alien-dictionary`): the judge accepts any valid answer, but the content test compares an approach animation's answer with the example's `expected` **exactly**. Only add approaches whose animation returns exactly the expected answer on every example (for example, one that keeps the same queue order). If the natural alternative (such as DFS) finds a different valid order, describe it in `best.why` or `solution.md` instead of adding it as an approach.
- **Known fragile references** (timing margins on the main solution, unrelated to approaches): `climbing-stairs`, `powx-n`, `detect-squares`, `balanced-binary-tree`. Some generators can't fully separate complexities: `counting-bits`, `min-cost-to-connect-all-points` (Kruskal), `find-median-from-data-stream` (O(n) insert). Expect "accepted" for slow alternatives there and word them honestly.

---

## 10. What's done and what's left

> **Status, 2026-11-06: all 150 problems have ranked approaches** (293 alternatives: 102 proven to time out, 2 proven to run out of memory, 189 accepted). The per-problem suggestions below are kept as a record of the plan. Use this guide when you add a new problem or revisit an existing one.

**Done (26):**
- Arrays & Hashing: all 9.
- Two Pointers: `valid-palindrome`.
- Sliding Window: `longest-substring-without-repeating-characters`.
- Stack: `daily-temperatures`.
- Binary Search: `koko-eating-bananas`.
- Linked List: `linked-list-cycle`.
- Trees: `diameter-of-binary-tree`.
- Heap: `kth-largest-element-in-a-stream`.
- Backtracking: `n-queens`.
- Tries: `implement-trie-prefix-tree`.
- Graphs: `rotting-oranges`.
- Advanced Graphs: `network-delay-time`.
- 1-D DP: `house-robber`.
- 2-D DP: `longest-common-subsequence`.
- Greedy: `maximum-subarray`.
- Intervals: `merge-intervals`.
- Math & Geometry: `powx-n`.
- Bit Manipulation: `missing-number`.

Check the current state yourself:

```bash
python3 -c "import json,glob; print(sorted(p.split('/')[2] for p in glob.glob('content/problems/*/meta.json') if json.load(open(p)).get('approaches')))"
```

**Remaining (124).** Each problem below has suggested alternatives. They are suggestions, not facts: confirm every verdict with the judge.
- `[G]` means the problem has a `Generator.java`, so a slower approach can be proven `tle`.
- `[no G]` means expect slow approaches to be accepted.
- `swap?` means the alternative may beat the current best, so check §5.
- `tie` means the same complexity, so `best.why` needs a real reason.
- `skip ok` means there is no instructive alternative, so it's fine to leave the problem alone.
- The current best is in parentheses.

### Two Pointers
- `two-sum-ii-input-array-is-sorted` [G] (two pointers, O(n), O(1)): brute force O(n²) (tle); binary search for each complement O(n log n); hash map O(n) time, O(n) space (it ignores the sortedness).
- `3sum` [G] (sort + two pointers, O(n²)): brute force over all triples O(n³) (tle); for each i, a hash set for the pair O(n²) with O(n) space.
- `container-with-most-water` [G] (two pointers, O(n)): brute force over all pairs O(n²) (tle).
- `trapping-rain-water` [G] (two pointers with running maxima, O(1) space): per bar, scan left and right maxima O(n²) (tle); prefix and suffix max arrays O(n) with O(n) space; monotonic stack O(n) with O(n) space.

### Sliding Window
- `best-time-to-buy-and-sell-stock` [G] (cheapest day so far): brute force over all pairs O(n²) (tle).
- `longest-repeating-character-replacement` [G] (length − max freq ≤ k): brute force over every substring with counts (tle); a window that recomputes the max over 26 counts each step, O(26·n).
- `permutation-in-string` [G] (fixed window + counts): sort every window O(n · m log m) (tle?); compare all 26 counts every step, O(26·n).
- `minimum-window-substring` [G] (grow/shrink window): brute force over all substrings (tle); a window that compares full count arrays each step.
- `sliding-window-maximum` [G] (monotonic deque, O(n)): brute force O(n·k) (tle); max-heap with lazy deletion O(n log n).

### Stack
- `valid-parentheses` [G] (stack): repeatedly delete "()", "[]", "{}" pairs O(n²) (tle).
- `min-stack` [G] (pairs, O(1)): getMin scans the stack O(n) (tle); main stack + min-only stack (tie, less memory on average, so explain).
- `evaluate-reverse-polish-notation` [no G] (operand stack): recursion from the end (tie). skip ok.
- `generate-parentheses` [no G] (backtracking on counts): generate all 2²ⁿ strings and validate O(2²ⁿ·n) (accepted).
- `car-fleet` [G] (sort + stack): **swap?** after sorting, a single "slowest arrival so far" variable gives O(1) extra instead of a stack.
- `largest-rectangle-in-histogram` [G] (monotonic stack): brute force over all pairs O(n²) (tle); divide and conquer on the minimum, O(n log n) on average and O(n²) on sorted input (tle?).

### Binary Search
- `binary-search` [no G]: linear scan O(n) (accepted).
- `search-a-2d-matrix` [no G] (flattened binary search): full scan O(m·n); staircase from the top-right O(m + n); row then column binary search (tie).
- `find-minimum-in-rotated-sorted-array` [no G]: linear scan O(n).
- `search-in-rotated-sorted-array` [no G]: linear scan O(n); find the pivot, then binary search (two passes, tie).
- `time-based-key-value-store` [G] (per-key history + binary search): linear scan of the history on every get O(n) (tle).
- `median-of-two-sorted-arrays` [no G] (partition binary search): merge both arrays O(m+n) time and space; two-pointer walk to the middle O(m+n) with O(1) space.

### Linked List
- `reverse-linked-list` [no G] (iterative): recursive O(n) stack; copy values into an array and rewrite O(n) space.
- `merge-two-sorted-lists` [no G] (dummy splice): recursive O(m+n) stack; collect, sort and rebuild O((m+n) log(m+n)).
- `reorder-list` [G] (middle + reverse + weave, O(1) space): array of nodes + two pointers O(n) space; brute force that repeatedly finds the tail O(n²) (tle).
- `remove-nth-node-from-end-of-list` [no G] (one pass, gap pointers): two passes, length then removal (tie, explain).
- `copy-list-with-random-pointer` [G] (hash map, two passes, O(n) space): **swap?** the interleaving technique uses O(1) extra space; brute force that finds each random target's index by scanning O(n²) (tle).
- `add-two-numbers` [no G]: recursive with carry (tie). skip ok. Converting to numbers overflows, so don't use it.
- `find-the-duplicate-number` [G] (Floyd on i → nums[i]): brute force O(n²) (tle); hash set O(n) space; sort O(n log n) (modifies the input, which the problem forbids, so say so); binary search on the value range with counting O(n log n), O(1).
- `lru-cache` [G] (hash map + doubly linked list): a list with linear search for recency O(n) per op (tle); Java `LinkedHashMap` with access order (tie: the library does the same, so explain).
- `merge-k-sorted-lists` [G] (min-heap O(N log k)): merge lists one by one O(N·k) (tle); collect, sort and rebuild O(N log N); pairwise divide and conquer O(N log k) (tie in time, check space).
- `reverse-nodes-in-k-group` [no G] (in-place group reversal): stack of k nodes per group O(k) space; recursive.

### Trees
- `invert-binary-tree` [no G] (recursion): BFS with a queue (tie). skip ok.
- `maximum-depth-of-binary-tree` [no G]: BFS level count; iterative DFS (tie). skip ok.
- `balanced-binary-tree` [G] (bottom-up with early exit): top-down, recomputing heights at every node, O(n²) on skewed trees (tle?). The reference margin here is thin.
- `same-tree` [no G]: serialize both trees and compare strings (O(n) extra); iterative BFS (tie).
- `subtree-of-another-tree` [no G] (try every start, O(n·m)): **swap?** serialization with null markers + KMP/string search is O(n + m).
- `lowest-common-ancestor-of-a-binary-search-tree` [no G] (BST walk, O(1) space): recursive walk O(h) stack; generic binary-tree LCA that ignores BST order, O(n).
- `binary-tree-level-order-traversal` [no G]: DFS with a depth index (tie). skip ok.
- `binary-tree-right-side-view` [no G]: DFS right-first with depth (tie). skip ok.
- `count-good-nodes-in-binary-tree` [G] (carry the path max down): for each node, walk up via a parent map, O(n·h) (tle on skewed trees).
- `validate-binary-search-tree` [G] (min/max window): per node, scan its whole subtree for min/max, O(n²) (tle); in-order into a list, then check sorted, O(n) space.
- `kth-smallest-element-in-a-bst` [no G] (iterative in-order, stops at k): full in-order into a list O(n).
- `construct-binary-tree-from-preorder-and-inorder-traversal` [G] (index map, O(n)): linear search for each root in inorder, O(n²) (tle on skewed trees).
- `binary-tree-maximum-path-sum` [G] (post-order, O(n)): for every node, recompute the best downward paths separately, O(n²) (tle).
- `serialize-and-deserialize-binary-tree` [G] (preorder with null markers): level-order BFS serialization (tie). skip ok.

### Heap / Priority Queue
- `last-stone-weight` [no G] (max-heap O(n log n)): sort every round O(n² log n); sorted-list insertion O(n²).
- `k-closest-points-to-origin` [no G] (max-heap of size k): sort all O(n log n); quickselect O(n) average and O(n²) worst. If you add quickselect, `best.why` must address the average-case win honestly, or swap.
- `kth-largest-element-in-an-array` [G] (min-heap of size k, "or quickselect"): sort O(n log n); quickselect, with the same honesty rule as above.
- `task-scheduler` [no G] (counting formula, O(m)): simulation with a max-heap + cooldown queue.
- `design-twitter` [no G] (merge with a heap): gather every followee tweet and sort on every feed call.
- `find-median-from-data-stream` [G] (two heaps): sorted list with insertion O(n) per add (the generator may not separate it, so expect accepted); sort on every findMedian (tle?).

### Backtracking (no generators: alternatives will be accepted, so judge them on work done)
- `subsets`: cascading (iterative) and bitmask enumeration (ties, explain).
- `combination-sum`: unsorted backtracking with no pruning (explores dead branches).
- `combination-sum-ii`: generate all, then dedupe with a set (much more work).
- `permutations`: insertion-based; swap-based in place (ties).
- `subsets-ii`: generate all subsets, then dedupe sorted lists with a set.
- `word-search`: a separate visited matrix O(m·n) space vs in-place marking.
- `palindrome-partitioning`: precompute a palindrome table O(n²), which can beat on-the-fly checks, so check §5.
- `letter-combinations-of-a-phone-number`: iterative BFS with a queue (tie).

### Tries
- `design-add-and-search-words-data-structure` [G]: a word list scanned with wildcard compare on every search O(N·L) (tle?); words bucketed by length.
- `word-search-ii` [G]: run Word Search separately for every word (tle).

### Graphs
- `number-of-islands` [G], `max-area-of-island` [G]: BFS; union-find (ties, explain).
- `clone-graph` [no G]: recursive DFS (tie). skip ok.
- `walls-and-gates` [G] (multi-source BFS): BFS from each gate separately O(g·m·n) (tle).
- `pacific-atlantic-water-flow` [G] (reverse BFS from oceans): from every cell, search for both oceans O((m·n)²) (tle).
- `surrounded-regions` [G] (flood fill from the border): per region BFS that checks whether it touches the border (tie); naive per-cell search (tle).
- `course-schedule` [G], `course-schedule-ii` [G] (Kahn): DFS with three colors (tie); repeatedly scan for a course with no prerequisites, O(V·(V+E)) (tle).
- `graph-valid-tree` [G], `number-of-connected-components-in-an-undirected-graph` [G] (union-find): DFS/BFS (ties).
- `redundant-connection` [G] (union-find): for each edge, DFS to check whether a path already exists, O(E·(V+E)) (tle).
- `word-ladder` [G] (wildcard buckets): BFS comparing every word pair O(N²·L) (tle); BFS trying all 26 letters per position; bidirectional BFS.

### Advanced Graphs
- `reconstruct-itinerary` [no G] (Hierholzer): backtracking DFS with sorted adjacency (exponential worst case, likely accepted).
- `min-cost-to-connect-all-points` [G] (Prim, O(n²)): Kruskal over all n² edges O(n² log n); Prim with a heap. The generator can't separate these, so expect accepted.
- `swim-in-rising-water` [G] (heap frontier): binary search on t + BFS (tie); try every t with a BFS, O(n⁴) (tle).
- `alien-dictionary` [no G] (Kahn): DFS topological order (tie). skip ok.
- `cheapest-flights-within-k-stops` [G] (Bellman-Ford with k+1 rounds): BFS by levels; Dijkstra over (city, stops); DFS over all paths (tle).

### 1-D Dynamic Programming
For each: plain recursion (tle where `[G]`), memoized recursion (accepted). If the current best keeps a full dp array and two variables would do, that's **swap?**
- `climbing-stairs` [G] (the reference margin is thin), `min-cost-climbing-stairs` [G], `house-robber-ii` [G], `decode-ways` [G], `coin-change` [G] (also BFS over amounts), `word-break` [G] (also BFS over indices), `partition-equal-subset-sum` [G] (also memo by (i, sum); a bitset is a tie).
- `longest-palindromic-substring` [G] (expand around center): brute force O(n³) (tle); DP table O(n²) space. Manacher is O(n), so **swap?** if you add it.
- `palindromic-substrings` [G]: brute force O(n³) (tle); DP table O(n²) space.
- `maximum-product-subarray` [G]: brute force O(n²) (tle).
- `longest-increasing-subsequence` [G] (patience, O(n log n)): recursion (tle); O(n²) DP (tle at raised limits?).

### 2-D Dynamic Programming
For each: plain recursion (tle), memoized recursion (accepted). If the current best is a full 2-D table and one rolling row does the same job, that's **swap?** (the LCS precedent).
- `unique-paths` [G]: also combinatorics in O(min(m, n)), **swap?** (mind overflow; use long).
- `best-time-to-buy-and-sell-stock-with-cooldown` [G], `coin-change-ii` [G], `target-sum` [G] (also the subset-sum transform), `interleaving-string` [G], `distinct-subsequences` [G], `edit-distance` [G], `regular-expression-matching` [G].
- `longest-increasing-path-in-a-matrix` [G] (DFS + memo): DFS from every cell without memo (tle); topological peeling by out-degree (tie).
- `burst-balloons` [G] (interval DP, O(n³)): recursion over removal orders (tle).

### Greedy
- `jump-game` [G]: backtracking (tle); O(n²) DP (tle?); greedy from the end (tie).
- `jump-game-ii` [G]: O(n²) DP (tle?).
- `gas-station` [G]: try every start, O(n²) (tle).
- `hand-of-straights` [G] (sorted counts): sort, then repeatedly remove from a list, O(n²) (tle).
- `merge-triplets-to-form-target-triplet` [no G]: skip ok.
- `partition-labels` [no G]: for each part, rescan forward for last occurrences, O(n²).
- `valid-parenthesis-string` [G] (range of open counts): backtracking over each `*` (tle); O(n²) DP; two stacks (tie).

### Intervals
- `insert-interval` [G] (one pass, O(n)): append, sort and merge, O(n log n).
- `non-overlapping-intervals` [G] (greedy by end): O(n²) DP (tle).
- `meeting-rooms` [G]: compare every pair, O(n²) (tle).
- `meeting-rooms-ii` [G] (min-heap): count overlaps at every start, O(n²) (tle); two sorted arrays of starts and ends (tie, explain).
- `minimum-interval-to-include-each-query` [G] (offline sweep + heap): for each query, scan all intervals, O(n·q) (tle).

### Math & Geometry
- `rotate-image` [no G] (transpose + reverse): copy into a new matrix, O(n²) space; four-way swap per layer (tie).
- `spiral-matrix` [no G] (boundaries): direction vector + visited matrix, O(m·n) space.
- `set-matrix-zeroes` [G] (first row/column markers, O(1)): row/column boolean arrays O(m+n); a full copy O(m·n).
- `happy-number` [no G] (Floyd): a hash set of seen numbers.
- `plus-one` [no G]: skip ok.
- `multiply-strings` [G] (grade-school digit array): repeated addition (tle).
- `detect-squares` [G] (count map): store points in a list and check every pair per query (tle). The reference margin is thin.

### Bit Manipulation
- `single-number` [G] (XOR): hash set O(n) space; sort O(n log n); 2·sum(set) − sum.
- `number-of-1-bits` [no G] (n & (n − 1)): check all 32 bits (tie). skip ok.
- `counting-bits` [G] (DP on i >> 1): count bits per number, O(n log n). The generator can't separate this, so expect accepted.
- `reverse-bits` [no G]: via a string (accepted). skip ok.
- `sum-of-two-integers` [no G]: skip ok.
- `reverse-integer` [no G]: string reversal + long parse with a range check.

---

## 11. Definition of done for a problem

- [ ] `approaches/<id>/{Solution.java, trace.ts, explanation.md}` exist for every listed approach.
- [ ] `meta.json` has `best` (title and why) and `approaches` (id, title, time, space, verdict, plus `tle` or `oom` when proven), ordered weakest to strongest.
- [ ] `solution.md` has no `## Brute force` section and contradicts nothing.
- [ ] If the best was swapped, the main files, `pattern`, `complexity` and `hints.json` are updated, and the visual hint's `until` label exists.
- [ ] `runner.jar verify` exits 0, with one "as its verdict says" line per approach.
- [ ] `SLUG=<slug> npx vitest run src/viz/content.test.ts` passes, and `npx tsc --noEmit` is clean.
- [ ] Viewed in the app: each row's animation runs, highlights the right lines, and shows the cost.

## 12. Report format (per section, after committing)

For each problem:
- the approaches added (id, time/space, verdict type)
- whether the best was swapped
- the verify lines
- the vitest count
- anything that deviated from §10 (an expected `tle` that turned out accepted, a skipped problem, a fragile timing margin)

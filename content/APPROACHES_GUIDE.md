# Guide: ranked approaches for a problem

You are adding ranked approaches to a problem in **Trace**, the Practice tab of Hone. Each problem has a Java judge, step-by-step animations and hints, and every problem compares several solutions ("approaches"): every alternative has its own Java code, animation and write-up, and one approach is marked **Best** with the reason it wins. Use this guide when you add a new problem or a new alternative to an existing one.

Read this whole file before writing anything. Then read `content/CONTENT_GUIDE.md`, the authoring guide for problems. This file only adds to it.

---

## 1. Ground rules

- **Work on `master` only.** Don't create branches or git worktrees and don't open pull requests. The repository owner asked for this explicitly.
- **Commit after each problem or small batch of problems**, once every check in §8 passes. Use a plain imperative subject line ("Add ranked approaches to Word Ladder"), then a short body. **Never add `Co-Authored-By` lines.** Push to `origin master` if you have push access.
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
     ├── Solution.java ─┐                      problem list: "3 approaches"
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
5. Don't add an alternative just to have one. If no instructive alternative exists, leave the problem without approaches and list it in your report.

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
2. Pick 1–3 alternatives. Decide whether any beats the current best (§5).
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

## 8. Before each commit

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

## 9. Lessons learned

- **The judge is the source of truth.** Several planned "times out" claims turned out to be "accepted" (no generator, or a generator that only produces easy inputs). Always run `check` before writing the verdict.
- **Verify under the app's limits.** Floyd–Warshall was first "proven" to time out under a 6 GB heap. In the app it runs out of memory. That's why verify now uses a child JVM with `-Xmx1g`.
- **Swap when something truly dominates.** This happened twice (Group Anagrams, LCS). In both cases hints 2 and 3 were rewritten and the visual hint's `until` label was kept.
- **Sorting animations:** for short example lists, Java's sort really is an insertion sort (TimSort uses binary insertion sort below 32 elements), so animating line `list.sort(...)` as insertions is honest. Say so in the note, and give the d·log d estimate.
- **Plain recursion blows up the frame budget.** Show repeated subcalls as one frame with an exact count of redone calls (see `house-robber/approaches/plain-recursion`) so frames stay linear while the counter stays exact.
- **Tiny examples give tiny traces.** Fewer than 15 frames is fine when the example is tiny. Don't pad with filler frames.
- **Write verdict numbers at the problem's own limits** from `problem.md`. Many limits here are raised above the usual interview versions.
- **Remove contradictions.** One old `solution.md` claimed an `int` sum "never leaves the int range". It wraps, and only happens to give the right answer. The claim was deleted when the Gauss-sum approach got its own write-up.
- **Deep recursion in animations:** nested `yield*` generators overflow the browser's JavaScript stack somewhere between 2,000 and 5,000 levels, but legal custom inputs can recurse 10⁴ deep. Recursive traces need a depth cap (for example 1,000 calls) plus a frame budget. Past either limit, finish the work without frames, using a precomputed table or an explicit-stack simulation, so the answer and counters stay exact. See `coin-change/approaches/memoized-recursion` and `longest-increasing-subsequence/approaches/plain-recursion`.
- **Custom-checker problems** (`"compare": "custom"`, for example `course-schedule-ii` and `alien-dictionary`): the judge accepts any valid answer, but the content test compares an approach animation's answer with the example's `expected` **exactly**. Only add approaches whose animation returns exactly the expected answer on every example (for example, one that keeps the same queue order). If the natural alternative (such as DFS) finds a different valid order, describe it in `best.why` or `solution.md` instead of adding it as an approach.
- **Known fragile references** (timing margins on the main solution, unrelated to approaches): `climbing-stairs`, `powx-n`, `detect-squares`, `balanced-binary-tree`. Some generators can't fully separate complexities: `counting-bits`, `min-cost-to-connect-all-points` (Kruskal), `find-median-from-data-stream` (O(n) insert). Expect "accepted" for slow alternatives there and word them honestly.

---

## 10. Definition of done for a problem

- [ ] `approaches/<id>/{Solution.java, trace.ts, explanation.md}` exist for every listed approach.
- [ ] `meta.json` has `best` (title and why) and `approaches` (id, title, time, space, verdict, plus `tle` or `oom` when proven), ordered weakest to strongest.
- [ ] `solution.md` has no `## Brute force` section and contradicts nothing.
- [ ] If the best was swapped, the main files, `pattern`, `complexity` and `hints.json` are updated, and the visual hint's `until` label exists.
- [ ] `runner.jar verify` exits 0, with one "as its verdict says" line per approach.
- [ ] `SLUG=<slug> npx vitest run src/viz/content.test.ts` passes, and `npx tsc --noEmit` is clean.
- [ ] Viewed in the app: each row's animation runs, highlights the right lines, and shows the cost.

## 11. Report format (after committing)

For each problem:
- the approaches added (id, time/space, verdict type)
- whether the best was swapped
- the verify lines
- the vitest count
- anything that deviated from the plan (an expected `tle` that turned out accepted, a skipped problem, a fragile timing margin)

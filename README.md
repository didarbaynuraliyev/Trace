# Trace

A local practice platform for the NeetCode 150. Solve problems in Java, get judged against hidden and stress tests, watch every algorithm move step by step, and open hints only when you need them.

```
 Browser · React + TypeScript
┌─────────────┐  ┌─────────────┐  ┌───────────────────────┐
│ Roadmap     │  │ Monaco      │  │ Visualizer            │
│ + progress  │  │ Java editor │  │ trace.ts ─▶ frames ─▶ │
└──────▲──────┘  └──────┬──────┘  │ SVG/CSS scene         │
       │                │         └───────────▲───────────┘
       │ REST           │ run/submit/trace    │ JDI steps
       │                ▼                     │ (your code)
┌──────┴──────────────────────────────────────┴───────────┐
│ Spring Boot API (backend/)                              │
│ ProblemService · JudgeService · ProgressService         │
└──────┬────────────────┬─────────────────────┬───────────┘
       │ read           │ job dir             │ JDBC
       ▼                ▼                     ▼
┌─────────────┐  ┌───────────────────┐  ┌─────────────────┐
│ content/    │  │ runner.jar        │  │ SQLite          │
│ roadmap +   │  │ local JDK or      │  │ data/trace.db   │
│ problems    │  │ Docker sandbox    │  │                 │
└─────────────┘  └───────────────────┘  └─────────────────┘
```

- **runner/** is a dependency-free Java 21 program. `judge` compiles your `Solution` and the reference solution side by side, runs examples, hidden tests and generated stress tests, and compares the answers using the problem's comparison mode. Stress-test time limits are 10× the reference solution's time, so an O(n²) answer to an O(n) problem fails with Time Limit Exceeded. `trace` runs your code under the Java Debug Interface and records the call stack, locals and heap at every executed line.
- **backend/** (Spring Boot 4) serves the content, writes a job directory per request, and runs the runner either as a local JDK process or inside the `trace-runner` Docker image (no network, capped memory and CPU). Progress, notes, hints used and submissions live in SQLite.
- **frontend/** (React, Vite, Tailwind, Monaco) has two kinds of animation:
  - hand-written traces of each reference solution (`content/problems/<slug>/trace.ts`), used by visual hints and the solution walkthrough;
  - an automatic visualizer that turns the JDI trace of *your* code into the same scene: arrays with index pointers, maps, sets, stacks and queues, linked lists with their arrows, trees, graphs, and the call stack.

## Run it

Requirements: JDK 21 (newer works too), Node 20.19+, and optionally Docker.

```bash
./trace.sh            # first run builds everything, then serves http://127.0.0.1:8080
./trace.sh docker     # optional: build the sandbox image; Trace switches to Docker automatically
```

| Command | What it does |
|---|---|
| `./trace.sh` | Start Trace (builds on first run). `TRACE_PORT=9000 ./trace.sh` to change the port. |
| `./trace.sh build` | Rebuild everything. Run it after adding or editing problems, since animations are bundled into the web app. |
| `./trace.sh dev` | Backend plus the Vite dev server with hot reload on http://localhost:5173. |
| `./trace.sh verify [slug]` | Check problem content: reference solution vs examples, stress tests, and trace answers vs expected outputs. |
| `java -jar runner/build/libs/runner.jar check content/problems/<slug> My.java` | Judge any solution file against a problem's full test set from the command line. |
| `./trace.sh test` | Runner, backend and frontend unit tests. |

The server only listens on 127.0.0.1. Without the Docker image, submitted code runs as a normal process on your machine, which is fine for your own code. Build the image before exposing Trace anywhere else.

## Using it

- **Description** shows the statement and examples. **Run** (`⌘/Ctrl '`) checks the examples plus your own test cases. **Submit** (`⌘/Ctrl ↵`) runs every hidden and stress test.
- **Hints** open one at a time: a nudge, a visual hint that animates the key idea on an example, then the approach. Solving without opening hints or the solution counts as a *clean solve* on the roadmap.
- **Solution** has an animated walkthrough synced to the code (on the examples or any input you type), plus the write-up and complexity.
- **Several approaches, ranked.** 26 problems (all of Arrays & Hashing plus at least one in every section, marked "N approaches" on the roadmap) compare 2–4 solutions side by side (time, space, verdict), mark the best one and explain why it wins, and give every approach its own code, animation and write-up. "Times out" and "Out of memory" aren't guesses: `./trace.sh verify` judges every approach with the app's own limits and fails if a slow approach doesn't actually hit the limit it claims, or a correct one doesn't pass.
- **Visualize my code** steps through your own solution line by line, so you can see where it goes wrong.
- The timer starts when you start typing. Notes and code autosave per problem.
- The sun/moon button picks a color theme: **Paper** (warm light, for bright rooms), **Dusk** (soft slate dark, for evenings), **Ember** (warm dark with less blue, for late nights) or **Auto**, which follows the macOS appearance. None of them uses pure black or pure white. Body text stays between 10:1 and 13.5:1 contrast and every secondary color is at least 4.5:1 (WCAG AA), so nothing glares and nothing is too faint to read.

## Content

All 150 NeetCode problems have full content: statement, examples, hidden tests, a reference solution, three graduated hints, a write-up and an animation. Each problem is a folder in `content/problems/<slug>/`.

Many problems also have stress tests built so the usual slower approach (O(n²) instead of O(n), plain recursion instead of DP) runs out of time. To make that possible, some limits are larger than LeetCode's; every statement lists its own constraints. Design problems (Min Stack, LRU Cache, Trie, …) are judged as a sequence of calls, and problems with several valid answers (Course Schedule II, Alien Dictionary) use a custom checker. See [content/CONTENT_GUIDE.md](content/CONTENT_GUIDE.md) for the format, the visualization API, and the checks every problem must pass. Statements, examples, hints and solutions are written for this project rather than copied from LeetCode; each problem links to the original.

## Layout

```
content/     roadmap.json, CONTENT_GUIDE.md, problems/<slug>/
runner/      judge + JDI tracer (Java 21, no dependencies besides SLF4J), Dockerfile
backend/     Spring Boot API
frontend/    React app, visualization engine (src/viz), content tests
trace.sh     build and run helper
```

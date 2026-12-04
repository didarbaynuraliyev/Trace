# Trace

The Practice tab of Hone: 151 coding problems in 14 groups, from lookups and counting to dynamic programming, in an order where each group builds on the ones before it. Solve problems in Java, get judged against hidden and stress tests, watch every algorithm move step by step, and open hints only when you need them.

## A quick tour

### Every approach, compared and ranked

Each problem puts its best solution next to the slower ones, with time, space and a verdict the judge has actually confirmed. In Network Delay Time, Bellman-Ford really does time out and Floyd-Warshall really does run out of memory on the stress tests, and the card under the table explains why Dijkstra wins.

### Watch the algorithm move

Step through any approach on the examples or on your own input. The graph, the heap and the variables change with every step, the matching line of code is highlighted, and each step explains what just happened.

### Visualize your own code

Run *your* solution under the Java debugger and replay it line by line: arrays with index pointers, maps, sets, stacks, linked lists, trees and the call stack.

### Judged like the real thing

**Submit** runs the examples, the hidden tests and generated stress tests, so an O(n²) answer to an O(n) problem fails with Time Limit Exceeded. Solving without opening hints or the solution counts as a clean solve.

### Pair programming and bug squash

Four multi-file exercises judged by JUnit 5 tests: build a load balancer, a circuit breaker or a money-transfer core stage by stage, or find the bugs in a pricing library whose tests are red. Files open in tabs, the tests are readable, and each failure links to the line it happened on.

### Hints that show, not tell

Hints open one at a time, from a gentle nudge to the full approach. The visual hint animates the key idea on an example.

### Easy on the eyes

One dark palette, shared with Hone: a warm near-black ground, bone-coloured text, IBM Plex for text, headings and code, and two figure inks, blue and brown, that also mark progress.

### Works on a phone too

The Practice page and every problem page fit a phone screen: the panels stack in one column.

## How it works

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
│ roadmap +   │  │ in the Docker     │  │ data/trace.db   │
│ problems    │  │ sandbox           │  │                 │
└─────────────┘  └───────────────────┘  └─────────────────┘
```

- **runner/** is a dependency-free Java 21 program. `judge` compiles your `Solution` and the reference solution side by side, runs examples, hidden tests and generated stress tests, and compares the answers using the problem's comparison mode. Stress-test time limits are 10× the reference solution's time, so an O(n²) answer to an O(n) problem fails with Time Limit Exceeded. `trace` runs your code under the Java Debug Interface and records the call stack, locals and heap at every executed line.
- **backend/** (Spring Boot 4) serves the content, writes a job directory per request, and runs the runner inside the `trace-runner` Docker image. The sandbox has no network, runs as a non-root user, caps memory, CPU, processes and file size, sees the job directory read-only, and is killed when the job runs out of time. Each account (or address, when signed out) can run one job at a time and 20 a minute. Progress, notes, hints used and submissions live in SQLite.
- **frontend/** (React, Vite, Tailwind, Monaco) has two kinds of animation:
  - hand-written traces of each reference solution (`content/problems/<slug>/trace.ts`), used by visual hints and the solution walkthrough;
  - an automatic visualizer that turns the JDI trace of *your* code into the same scene: arrays with index pointers, maps, sets, stacks and queues, linked lists with their arrows, trees, graphs, and the call stack.

## Run it

Requirements: JDK 21 (newer works too), Node 20.19+, and Docker for running submitted code.

```bash
./trace.sh            # first run builds everything, including the sandbox image, then serves http://127.0.0.1:8081/practice/
./trace.sh docker     # rebuild only the sandbox image
```

| Command | What it does |
|---|---|
| `./trace.sh` | Start Trace (builds on first run). `TRACE_PORT=9000 ./trace.sh` to change the port. |
| `./trace.sh build` | Rebuild everything. Run it after adding or editing problems, since animations are bundled into the web app. |
| `./trace.sh dev` | Backend plus the Vite dev server with hot reload on http://localhost:5173/practice/. |
| `./trace.sh verify [slug]` | Check problem content: reference solution vs examples, stress tests, and trace answers vs expected outputs. |
| `java -jar runner/build/libs/runner.jar check content/problems/<slug> My.java` | Judge any solution file against a problem's full test set from the command line. |
| `./trace.sh test` | Runner, backend and frontend unit tests. |

The server only listens on 127.0.0.1. Submitted code runs only in the Docker sandbox: when Docker or the image is missing, Run and Submit answer "Running code is not available right now" and the terminal says what to do. Trace never falls back to running code outside the sandbox on its own. To run code without Docker on your own computer, start Trace with `TRACE_RUNNER=local ./trace.sh`; that runs submitted code as a normal process, so never use it where other people can reach Trace.

Trace lives in the `Prep` folder next to Hone and Accounts; `../start.sh` starts all three.

### Inside Hone

People open Trace as the **Practice** tab of Hone, at http://localhost:5190/practice/. Hone's dev server forwards everything under `/practice` to this server, so both run on one address with one top bar: Hone, then Today, Lessons, Practice and Review, Search and Account. Today, Lessons, Review and Search are Hone's pages; the bar links there on http://localhost:5190. Everything Trace serves sits under `/practice`: the server's context path, Vite's `base`, the router's `basename` and the API at `/practice/api`. Trace's own address, http://127.0.0.1:8081/practice/, still works on its own.

### Signing in

Problems, runs and submissions are open to everyone. **Sign in** in the top bar goes to the shared sign-in page of Accounts (Keycloak on http://localhost:8180, started with `../Accounts/accounts.sh`), the same account as in Hone. Inside Hone the two stay in step: when Hone is signed in and Practice is not, Practice signs in by itself (once per tab, so a failed sign-in cannot loop), and **Sign out** in Practice hands over to Hone, which saves your lessons, signs out of Practice and then out of Accounts. Signed in, solved problems, code, notes, hints, time and submissions are saved to your account. Signed out, nothing is saved, and the editor and notes say so.

The backend signs in with the authorization code flow and PKCE as the confidential client `trace`; `trace.sh` reads the client secret from `~/.config/prep-auth/secrets.env`, which `accounts.sh` creates. Progress and attempts in `data/trace.db` are keyed by the account's id. The session cookie is `TRACE_SESSION` (path `/practice`), and every change needs the `TRACE_XSRF` cookie's value in an `X-XSRF-TOKEN` header; that cookie has path `/` so Hone's pages can sign out of Practice too. In `./trace.sh dev`, Vite forwards `/practice/api`, `/practice/oauth2`, `/practice/login/oauth2` and `/practice/logout` to the backend and keeps the browser's host, so the callback is http://localhost:5173/practice/login/oauth2/code/accounts. The backend tests sign in against a fake Accounts server: the code flow with PKCE, a token from another issuer refused, CSRF and sign-out.

## Using it

- **Description** shows the statement and examples. **Run** (`⌘/Ctrl '`) checks the examples plus your own test cases. **Submit** (`⌘/Ctrl ↵`) runs every hidden and stress test.
- **Hints** open one at a time: a nudge, a visual hint that animates the key idea on an example, then the approach. Solving without opening hints or the solution counts as a *clean solve* on the Practice page.
- **Solution** has an animated walkthrough synced to the code (on the examples or any input you type), plus the write-up and complexity.
- **Several approaches, ranked.** Every problem (marked "N approaches" in the problem list) compares its best solution with 1–5 alternatives side by side (time, space, verdict), mark the best one and explain why it wins, and give every approach its own code, animation and write-up. "Times out" and "Out of memory" aren't guesses: `./trace.sh verify` judges every approach with the app's own limits and fails if a slow approach doesn't actually hit the limit it claims, or a correct one doesn't pass.
- **Visualize my code** steps through your own solution line by line, so you can see where it goes wrong.
- The timer starts when you start typing. Notes and code autosave per problem while you are signed in.
- One dark palette with no pure black or pure white. Body text stays at APCA Lc 90 or more, and every other text colour, including faded cells in the animations, at 4.5:1 or more (WCAG AA). `frontend/src/lib/palette.test.ts` checks it.

## Content

All 151 algorithm problems have full content: statement, examples, hidden tests, a reference solution, three graduated hints, a write-up and an animation. The four project exercises have starter files, read-only and hidden JUnit tests, a reference version of every file, hints and a write-up. Each problem is a folder in `content/problems/<slug>/`.

Many problems also have stress tests built so the usual slower approach (O(n²) instead of O(n), plain recursion instead of DP) runs out of time. To make that possible, some limits are larger than in the usual interview versions; every statement lists its own constraints. Design problems (Min Stack, LRU Cache, Trie, …) are judged as a sequence of calls, and problems with several valid answers (Course Schedule II, Alien Dictionary) use a custom checker. See [content/CONTENT_GUIDE.md](content/CONTENT_GUIDE.md) for the format, the visualization API, and the checks every problem must pass. Statements, examples, hints and solutions are written for this project.

## Layout

```
content/     roadmap.json, CONTENT_GUIDE.md, problems/<slug>/
runner/      judge + JDI tracer (Java 21; SLF4J, plus the JUnit 5 launcher for project exercises), Dockerfile
backend/     Spring Boot API
frontend/    React app, visualization engine (src/viz), content tests
trace.sh     build and run helper
```

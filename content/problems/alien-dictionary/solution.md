## Intuition

A sorted dictionary hides its alphabet in the places where neighbouring words first differ. If `"cabe"` comes right before `"caed"`, the words agree on `ca` and first differ at `b` vs `e`, so `b` comes before `e`. Everything after that position says nothing, because the order of the two words was already decided there.

Each such fact is a directed edge between two letters. The alphabet is any ordering of the letters that respects every edge: a **topological order**. If the edges form a cycle, no alphabet exists.

## Brute force

Try every ordering of the distinct letters and check whether the word list is sorted under it. With `U` distinct letters that is `U!` orderings, hopeless beyond about ten letters.

## Rules from neighbours, then Kahn's algorithm

1. For each pair of neighbouring words, skip their common prefix:
   - If one word ran out, the pair is fine when the first word is the shorter one. If the first word is longer (like `"mnop"` before `"mn"`), no alphabet can sort them, so return `""`.
   - Otherwise add the edge `a[j] → b[j]`, counting it only once, and raise the in-degree of `b[j]`.
2. Collect every letter that appears in any word, since letters without rules still belong in the answer.
3. Queue the letters with in-degree 0 in alphabetical order. Repeatedly take one, append it to the answer, and lower the in-degree of each letter it points to. Queue a letter when its in-degree reaches 0.
4. If every letter was placed, return the answer. Otherwise some letters wait on each other in a cycle: return `""`.

In the first example the pairs give `b → e`, `c → a`, `d → b` and `a → d`. Only `c` starts with in-degree 0, and taking letters one at a time yields `cadbe`.

Comparing only neighbours is enough. If word 1 comes before word 2 and word 2 before word 3, the rules from those two pairs already imply that word 1 comes before word 3.

## Complexity

- **Time:** O(C), where `C` is the total number of letters, to compare neighbours and collect letters. The topological sort works on at most 26 letters and 26² edges, a constant.
- **Space:** O(1) beyond the input: a 26 × 26 table and a few 26-entry arrays.

## Pitfalls

- **Only the first difference counts.** Letters after it don't give any rule.
- **A word before its own prefix** (`"mnop"` before `"mn"`) is invalid even though no letters differ.
- **Duplicate edges:** with a set or a 26 × 26 table, count each edge once. Raising the in-degree twice for one stored edge means the letter never reaches 0.
- **Letters without any rule** still have to appear in the answer.

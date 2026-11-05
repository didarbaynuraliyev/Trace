## How it works

1. For **every** pair of words `words[i]` and `words[k]` with `i < k`, not just neighbours, skip their common prefix.
2. If one word ran out and the earlier word `a` is the longer one, no alphabet can sort them: return `""`. Otherwise the first differing letters give a rule `a[j] → b[j]`, stored once in `before` with `indegree` raised once.
3. Then run exactly the same Kahn's algorithm as the best approach: queue the letters with in-degree 0 in alphabetical order, take them one by one, and return `""` if some letters never reach in-degree 0.

The extra pairs never change the answer. If an alphabet exists, the list is sorted under it, and sorted order chains from neighbour to neighbour: a rule from words that are further apart is already forced by the neighbour rules (in the first example, `c → d` follows from `c → a` and `a → d`). Such a rule even leaves Kahn's queue order unchanged, because the letter it points at still has to wait for the last letter of that chain.

## Complexity

- **Time:** O(n·C) for `n` words with `C` letters in total. Each of the n·(n − 1)/2 pairs reads at most the shorter word. At 100 words of 100 letters that is 4,950 pairs and up to about 5·10⁵ letter comparisons. The topological sort is the same constant 26-letter work as before.
- **Space:** O(1) beyond the input: the same 26 × 26 table and 26-entry arrays.

## Compared with the best approach

It feels safer to compare everything, but it only repeats what the neighbours already say. With 100 words it compares 4,950 pairs where 99 neighbour pairs suffice, about 50 times the work, for no new information. On these limits it is still fast and accepted, so it's harmless as a first draft. The lesson to take from it is the transitivity argument that lets the best approach stop at neighbours.

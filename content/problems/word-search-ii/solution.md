## Intuition

Finding one word on a board is a backtracking walk: step to a neighbour that holds the next letter, and back up when the walk gets stuck. With many words, most of those walks are the same. "stop" and "star" both begin with s → t, and a separate search per word walks that beginning twice from every s on the board.

A trie of the words shares those beginnings. Walk the board and the trie at the same time: stepping onto a cell means following the edge for that cell's letter. If the trie has no such edge, no word continues this way, and the walk stops at once. One walk from s reaches "stop", backs up to "st", and goes on to "star" without repeating the first two steps.

## Brute force

Run the classic single-word search for every word: try each cell as a start, then backtrack through matching neighbours. One word of length L costs up to O(m · n · 3ᴸ). On a board made almost entirely of a's, with thousands of words like "aaaaaaab…", every word repeats the same enormous set of a-only walks before failing. The stress test does exactly that and takes about 10 seconds this way.

## Trie + backtracking DFS

1. **Build the trie.** Insert each word, and store the word itself on its last node (`node.word = word`). The DFS can then read the word off the node without rebuilding it from the path.
2. **Start a DFS from every cell** with the trie root as `parent`. In `dfs(r, c, parent)`:
   - Return if `(r, c)` is off the board, if the cell is `'#'` (already on the current path), or if `parent` has no child for the cell's letter.
   - Move to `node = parent.next[letter]`. If `node.word` is set, add it to the answer and set it to `null`. Clearing it guarantees each word is reported once, even if it can be traced in several places.
   - Overwrite the cell with `'#'`, recurse into the four neighbours with `node` as the new parent, then restore the letter.
3. **Prune finished branches.** After the recursion, if `node` has no children and no word, nothing below it can produce an answer. Remove it from `parent` (and decrement `parent.children`). Removals cascade upwards, so once every word under a prefix is found, later walks never take that prefix again.

## Complexity

- **Time:** O(m · n · 4 · 3ᴸ⁻¹) in the worst case, where L is the longest word length. The first step from a cell has 4 directions and every later step at most 3, because the walk never steps back onto its own path. Building the trie adds O(total letters in words). In practice the trie stops almost every walk after a few letters.
- **Space:** O(total letters in words) for the trie, plus O(L) recursion depth.

## Pitfalls

- **Reporting a word twice:** if a word can be traced in two places, the second walk finds it again. Set `node.word = null` after the first find, or keep a result set.
- **Forgetting to restore the cell:** after the recursion, put the letter back. Otherwise later walks see a `'#'` where a letter should be.
- **Stopping after the first word:** a node can hold a word *and* have children ("no" and "noon"). Record the word, then keep exploring.
- **Checking `'#'` before the bounds:** test the bounds first, or `board[r][c]` throws on cells off the board.

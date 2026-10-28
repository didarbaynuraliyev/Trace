## Intuition

Store the words in a trie, so that every stored word is a path of letter edges from the root. Searching for a plain word walks one path. A dot does not say which edge to take, so it has to take all of them: the search becomes a depth-first search that splits at each dot and follows single edges everywhere else.

With "bed", "cat" and "cot" stored, `search(".ot")` lets the dot be `b` first. `b` has no `o` child, so that branch dies at once. It then lets the dot be `c`, follows `o` and `t`, and lands on the flagged node "cot".

## Brute force

Keep a list of words. For each search, compare the pattern with every stored word of the same length, letter by letter, letting a dot match anything. That is O(n · L) per search: with 4·10⁴ stored words and 4·10⁴ searches, about 1.6·10⁹ comparisons.

Another option is a hash set, with every dot replaced by each of the 26 letters in turn. That is 26ᵈ lookups per search, each of which hashes the whole word. It works for at most 2 dots, but it repeats work the trie gets for free: patterns that differ only after the dot share all of their earlier steps.

## Trie with wildcard DFS

- **addWord(word):** an ordinary trie insert. Walk from the root, create each missing child, and set `end = true` on the last node.
- **search(word):** return `matches(word, 0, root)`, where `matches(word, i, node)` asks whether the pattern from position `i` onward can be completed below `node`:
  - `i == word.length()`: return `node.end`. Using up the pattern on a node that is only a prefix does not count.
  - `word[i]` is a letter: follow `node.next[letter]`. If it is `null`, return `false`.
  - `word[i]` is `.`: loop over all 26 children and recurse into every non-null one. Return `true` at the first success, and `false` if all of them fail.

## Complexity

- **Time:** O(L) for `addWord`. A search with no dots is O(L). Each dot multiplies the number of branches by at most 26, so a search with `d` dots visits O(26ᵈ · L) nodes. That number is also capped by the size of the trie, because no node is visited twice in one search.
- **Space:** O(total letters added) for the trie, plus O(L) recursion depth during a search.

## Pitfalls

- **Returning `true` at the end of the pattern without checking `end`:** with only "cat" stored, `search("c.")` must be `false`.
- **Stopping after the first child at a dot:** the first branch can fail while a later one succeeds, so keep looping until one returns `true`.
- **Creating nodes while searching:** `search` must only read. Reusing the insert loop (or a `computeIfAbsent`) inside `search` quietly adds the searched pattern's letters to the trie.
- **Length mismatches:** `"ca."` must not match "cats". The base case `i == word.length()` together with `node.end` handles this.

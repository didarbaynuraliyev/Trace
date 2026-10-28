## Intuition

Words with the same beginning should not store that beginning twice. Picture a tree whose edges are letters: the path root → `n` → `o` → `t` → `e` spells "note", and "nose" walks the same `n` and `o` edges before branching off at `s`. Every node then stands for one prefix, and a question about a prefix becomes "does this path exist?", which takes one step per letter.

One flag per node finishes the picture. After inserting "note" and "nose", the node for "no" exists, so "no" is a valid prefix. It is not a word until someone inserts "no" and that node is flagged as a word end.

## Brute force

Store the words in a list. `insert` appends, `search` compares the argument with every stored word, and `startsWith` checks whether any stored word begins with it. Each query costs O(n · L) for n stored words. With 5·10⁴ words followed by 5·10⁴ queries, that is about 2.5·10⁹ comparisons.

A hash set fixes `search` but not `startsWith`. Storing every prefix of every word in a second set does fix it, but each insert then copies O(L²) characters.

## Trie with child arrays

Each node holds `next[26]` (the child for each letter, or `null`) and a boolean `end`.

- **insert(word):** start at the root. For each letter, create `next[letter]` if it is missing, then move into it. Finally set `end = true`.
- **walk(text):** start at the root and follow `next[letter]` for each letter. If a link is missing, return `null`.
- **search(word):** `walk(word)` must reach a node, and that node must have `end` set.
- **startsWith(prefix):** `walk(prefix)` must reach a node. Nodes are only ever created by inserts, so any node that exists lies on the path of some inserted word.

With "note", "nose", then `search("no")`: the walk reaches the node for "no", but its `end` flag is off, so the answer is `false`. `startsWith("no")` only needs the node to exist, so it returns `true`.

## Complexity

- **Time:** O(L) per call, where L is the length of its argument. The number of stored words never matters.
- **Space:** O(total letters inserted) nodes, each with 26 links. Shared prefixes are stored once.

## Pitfalls

- **Forgetting the end flag:** without it, `search` cannot tell the inserted word "no" apart from the prefix of "note".
- **Creating nodes while searching:** `search` and `startsWith` must only read. If they create missing nodes, a later `startsWith` returns `true` for something nobody inserted.
- **Index with `letter - 'a'`:** the input has only lowercase letters, so the 26-slot array needs no hashing. A `HashMap<Character, Node>` also works, but it is slower and uses more memory.

## How it works

1. Set `dist[k] = 0` and every other time to ∞.
2. One round: go through every link `u → v` with length `w`. If `u` has been reached and `dist[u] + w < dist[v]`, lower `dist[v]`.
3. Repeat the round up to `n − 1` times. A fastest route has at most `n − 1` links, and after round `r` every route of up to `r` links has been counted. Stop early as soon as a round changes nothing.
4. Return the largest time in `dist`, or `-1` if some node is still ∞.

## Complexity

- **Time:** O(V · E). Up to V − 1 rounds, each relaxing all E links: up to 4·10⁹ relaxations with 2·10⁴ nodes and 2·10⁵ links.
- **Space:** O(V) for `dist`. It works straight off the `times` list, with no adjacency lists.

## Compared with the best approach

It's short, and it's the algorithm to reach for when some links have negative lengths, where Dijkstra gives wrong answers. Here every length is non-negative, and most of Bellman-Ford's work is wasted: each round re-checks every link, even links whose start node hasn't changed. If the links are listed against the direction of travel, a round moves the signal only one link further, so all n − 1 rounds are needed. Dijkstra settles nodes in order of arrival and uses each link once.

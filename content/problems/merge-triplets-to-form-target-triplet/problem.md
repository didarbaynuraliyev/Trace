You are given a list `triplets`, where each `triplets[i] = [a, b, c]` holds three integers, and a goal triplet `target = [x, y, z]`.

You may repeat the following **merge** as often as you like, including not at all: pick two different positions `i` and `j`, and overwrite `triplets[j]` with the position-wise maximum of the two,

`[max(aᵢ, aⱼ), max(bᵢ, bⱼ), max(cᵢ, cⱼ)]`.

Return `true` if, after some sequence of merges, `target` appears as one of the triplets in the list, and `false` otherwise.

### Constraints

- `1 ≤ triplets.length ≤ 10⁵`
- `triplets[i].length == target.length == 3`
- `1 ≤ aᵢ, bᵢ, cᵢ, x, y, z ≤ 1000`

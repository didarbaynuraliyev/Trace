## Intuition

Every value lies in `1..n`, so every value is also a valid index. Read the array as a set of arrows: index `i` points to index `nums[i]`. Each node has exactly one arrow out, so walking from any node must eventually repeat a node and go round a loop.

Start at index 0. Nothing points to 0 (no value is 0), so the walk from 0 is a straight tail that runs into a loop, shaped like the letter ρ. The node where the tail joins the loop has two arrows coming in: one from the tail and one from the end of the loop. Two arrows into node `d` means two indices hold the value `d`. **The loop's entrance is the duplicate.**

For `nums = [4, 3, 5, 2, 6, 1, 2]` the walk is `0 → 4 → 6 → 2 → 5 → 1 → 3 → 2 → …`. The loop is `2 → 5 → 1 → 3 → 2`, entered at 2, and indeed indices 3 and 6 both hold 2.

## Brute force: O(n²)

Compare every pair of positions and return the first value that appears twice. It respects both rules but takes about 4.5·10¹⁰ comparisons for `n = 3·10⁵`.

Faster ideas break a rule: sorting changes `nums`, and a hash set or a count array uses O(n) memory. (Binary search on the value with counting gets O(n log n) within the rules.)

## Floyd's cycle detection

**Phase 1, meet on the loop.** Start `slow` and `fast` at 0. Move `slow` one arrow and `fast` two arrows at a time until they land on the same node. Once both are on the loop, the gap between them shrinks by one every step, so they must meet.

**Phase 2, find the entrance.** Let the tail have `a` nodes before the entrance, the loop have length `c`, and the meeting point be `b` steps past the entrance. `slow` walked `a + b` steps and `fast` walked twice that, so the extra `a + b` steps are whole laps: `a + b` is a multiple of `c`. Walking `a` more steps from the meeting point therefore lands exactly on the entrance. So put a new pointer `finder` at 0, step `finder` and `slow` together, and they meet at the entrance after `a` steps.

## Complexity

- **Time:** O(n). Phase 1 ends within about two passes over the ρ, phase 2 within one.
- **Space:** O(1). Three integer pointers, and `nums` is only read.

## Pitfalls

- **Both phases count from the same start.** Phase 1 starts at index 0, so `finder` must start at 0 too. Starting it at `nums[0]` shifts the step count by one and walks past the entrance.
- **The answer is the entrance, not the meeting point.** In the example, slow and fast meet at 5, but the duplicate is 2.
- **The rules can't be checked here.** The judge only compares the returned value, so a sort or a hash set will pass the tests. In an interview they would not, so practise the O(1)-space version.

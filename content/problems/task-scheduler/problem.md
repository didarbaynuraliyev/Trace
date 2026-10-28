A processor has to run a list of `tasks`, each named by an uppercase letter. Every task takes exactly one time unit, and in each unit the processor either runs one task or sits **idle**.

Tasks may run in any order, but two runs of the **same** letter need a cooldown: at least `n` units must pass between them. If an `A` runs at time `t`, the next `A` can run at time `t + n + 1` at the earliest. Different letters need no gap.

Return the smallest number of time units needed to run every task.

### Constraints

- `1 ≤ tasks.length ≤ 10⁴`
- `tasks[i]` is an uppercase English letter.
- `0 ≤ n ≤ 100`

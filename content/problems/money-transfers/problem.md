Build the in-memory core of a payments service: accounts with balances, and transfers between them that stay correct when many threads run them at once. Amounts are whole cents in a `long`.

You edit `Bank.java`. The two exceptions are ready to use. Each stage has its own read-only test file. **Run** runs them; **Submit** also runs hidden checks of the same rules.

### Stage 1: accounts and transfers

- `open(String id, long balance)` opens an account. A blank id, a negative balance or an id that already exists is an `IllegalArgumentException`.
- `balance(String id)` returns the balance.
- `transfer(String from, String to, long amount)` moves `amount` from one account to the other.
  - An amount of zero or less, or `from` and `to` naming the same account, is an `IllegalArgumentException`.
  - An unknown or `null` id is an `UnknownAccountException`, and no money moves.
  - If `from` has less than `amount`, it is an `InsufficientFundsException` and nothing changes. Moving the whole balance is fine.
  - If the transfer would push the receiver past `Long.MAX_VALUE`, it is an `ArithmeticException` and nothing changes.
- `total()` returns the sum of every balance.

### Stage 2: many transfers at once

Transfers now arrive on many threads. Money is never created or lost, and no balance ever goes below zero, however the transfers interleave. Two threads racing to spend the last cent of an account must not both succeed.

### Stage 3: no deadlocks

Two threads sending money in opposite directions between the same accounts, or three threads sending money around a ring, must all finish.

### Stage 4: a total you can trust

`total()` may be called while transfers are running. It must always return a sum the bank really had at one moment: never one that counts money that has left one account but not yet reached the other.

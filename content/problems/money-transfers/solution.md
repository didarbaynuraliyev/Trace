## How the reference is built

- Accounts live in a `ConcurrentHashMap<String, Account>`. An `Account` holds its id and a `long` balance.
- Each transfer locks **both** accounts with `synchronized`, always in the order of their ids.
- A `ReentrantReadWriteLock` called `books` sits around everything: transfers and openings take the **read** lock, `total()` takes the **write** lock.

## Stage 1: validate first, then write

```java
if (source.balance < amount) throw new InsufficientFundsException(...);
target.balance = Math.addExact(target.balance, amount);
source.balance -= amount;
```

Both accounts are looked up before anything changes, so an unknown receiver can't swallow the sender's money. `Math.addExact` throws before the receiver's balance is written, so an overflow also changes nothing. The order of the last two lines matters for that reason.

## Stage 2: the check and the change are one step

"Is there enough money?" and "take the money" must happen under the same lock. Otherwise two threads both see the last cent, both pass the check, and the balance goes negative. With both accounts locked, the check, the debit and the credit run as one unit.

## Stage 3: a global lock order

Locking `from` and then `to` deadlocks with two threads moving money in opposite directions: thread 1 holds `a` and waits for `b`, thread 2 holds `b` and waits for `a`. The reference always locks the account with the smaller id first:

```java
Account first = source.id.compareTo(target.id) < 0 ? source : target;
Account second = first == source ? target : source;
```

A cycle of waits needs someone to hold a "larger" lock while waiting for a "smaller" one, and the order rules that out. The ring of three accounts is the same argument with one more thread.

## Stage 4: a snapshot without stopping the world for every transfer

Adding up balances one account at a time is not a snapshot: a transfer can take money from an account you have not reached yet and put it into one you already counted. The total comes out too high or too low, by exactly the amounts in flight.

The read-write lock solves it cheaply. Transfers hold the read lock, so any number of them still run in parallel; they are already kept apart by their own account locks. `total()` takes the write lock, which waits until the transfers in progress finish and holds back new ones until it has added everything up. Reading `balance` fields under the write lock is safe because every write to them happened under the read lock, and the lock hand-over makes those writes visible.

## Trade-offs worth saying out loud

- **A global lock is simpler.** One `synchronized` on the whole bank passes every test and can't deadlock. It also runs every transfer one at a time. Say that you would start there if throughput did not matter, then show the per-account version.
- **`tryLock` with a timeout** is the other deadlock answer: back off and retry instead of ordering. It works but needs a retry policy and can livelock under contention.
- **Real systems** keep balances in a database and get the same guarantees from transactions, row locks taken in a fixed order, or a ledger of immutable entries whose sum is the balance.

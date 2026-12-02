## The seven bugs

| # | File | Bug | Fix | Who catches it |
|---|---|---|---|---|
| 1 | `Sku` | `equals` without `hashCode`, so equal SKUs land in different hash buckets | add `hashCode` from `code` (or make `Sku` a record) | most visible tests |
| 2 | `Money.percentOf` | `cents * (percent / 100)` divides first, so any percent below 100 gives 0 | `(cents * percent + 50) / 100` | Money, Checkout |
| 3 | `Money.applyRate` | `cents * basisPoints / 10_000` truncates instead of rounding | `(cents * basisPoints + 5_000) / 10_000` | Money, Checkout |
| 4 | `Basket.items` | returns the internal map, so a caller can clear the basket | return an unmodifiable copy | hidden check |
| 5 | `MultiBuy.freeItems` | `quantity / buy` counts groups of `buy`, not `buy + 1` | `quantity / (buy + 1)` | Multi-buy, Checkout |
| 6 | `Checkout.subtotal` | `int sum` with `sum += long` overflows silently past about 21.4 million | `long sum` | hidden check |
| 7 | `Checkout.total` | tax is taken on the subtotal before the discount | discount first, then tax on the discounted amount | Checkout |

## An order that works

1. **Run everything and group the failures.** Five Checkout and Basket tests fail together, and one of them throws `UnknownSkuException` for `APPLE`, which is in the price list. One cause, many symptoms: start there.
2. **Bug 1.** The price list and the basket are `HashMap`s keyed by `Sku`. Without `hashCode`, `new Sku("APPLE")` hashes by identity, so a lookup with an equal but different object misses. Fixing it turns several red tests green at once.
3. **Bugs 2 and 3** show in `MoneyTest` as 0 and 164 where 150 and 165 are expected. Both are integer-arithmetic mistakes: divide last, and add half the divisor first to round half up.
4. **Bug 5** shows in `MultiBuyTest`: with "buy 2, get 1 free", two items give one free item. A group is the paid items plus the free one.
5. **Bug 7** is the last red test: 9,825 instead of 9,743. The rule says tax is on the discounted amount.
6. **Now everything is green, and two bugs remain.** Read each method against the rules: `items()` hands out the internal map, and `subtotal` accumulates `long` products into an `int`. Compound assignment (`+=`) inserts a narrowing cast, so it compiles without a warning and wraps around above `Integer.MAX_VALUE` cents.

## What the interviewer listens for

- A hypothesis before each change: "I think equal SKUs aren't found in the map because `hashCode` is missing."
- Fixing the cause, not the test: none of the fixes touch a test file.
- Noticing that green tests are not the end. Saying "the tests don't cover overflow or aliasing, here is what I'd add" is often what separates a strong bug squash from an average one.
- Small diffs. Each fix above is a few lines at most.

You join a team that owns a small pricing library for an online shop. Customers are being charged wrong amounts, and the test suite is red. Find the bugs and fix them.

All seven source files are editable; the four test files are read-only. **Run** runs those tests. They show most of the bugs, but not all: **Submit** adds hidden checks of the rules below, so read the code as well as the failures. Fix the code, not the behaviour the rules describe.

### The rules the library must follow

**Money.** Amounts are whole cents in a `long`. `Money.percentOf(cents, percent)` and `Money.applyRate(cents, basisPoints)` round to the nearest cent, and half a cent rounds up. A basis point is a hundredth of a percent, so 825 basis points is 8.25 %.

**Products.** A `Sku` names a product by its code. Two `Sku` objects with the same code are the same product everywhere: in the basket, in the price list, and in any set or map.

**Basket.** `add(sku, quantity)` needs a quantity of at least 1. Adding a product that is already in the basket adds to its quantity. `items()` returns each product with its quantity, in the order the products were first added. Callers can read it but can't change the basket through it.

**Offers.** `new MultiBuy(sku, buy)` means "buy `buy`, get one free": for every full group of `buy + 1` items, one is free. If several offers apply to one product, the customer gets the one with the most free items.

**Checkout.** `new Checkout(prices, offers, discountPercent, taxBasisPoints)`.

- `subtotal(basket)`: for each product, the items the customer pays for (quantity minus free items) times its price from the `PriceList`. A product with no price is an `UnknownSkuException`. Business customers place orders worth tens of millions, more cents than an `int` can hold.
- `total(basket)`: take the discount off the subtotal, then add tax on **what is left**: `discounted = subtotal − percentOf(subtotal, discountPercent)` and `total = discounted + applyRate(discounted, taxBasisPoints)`.

### In the round

Bug squash rounds reward the way you search as much as the fixes. Run the tests first, start with the failure that breaks the most tests, and say what you think each bug is before you change a line.

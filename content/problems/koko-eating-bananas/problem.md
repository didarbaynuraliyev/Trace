Koko has found some piles of bananas: pile `i` holds `piles[i]` bananas. The keeper will be back in `h` hours, and she wants to finish everything before then.

She picks one eating speed `k` (bananas per hour) and sticks to it. Every hour she chooses a single pile and eats `k` bananas from it. If that pile has fewer than `k` left, she finishes it and waits for the rest of the hour without starting another pile.

Return the **smallest** integer `k` that lets her eat every banana within `h` hours.

### Constraints

- `1 ≤ piles.length ≤ 10⁴`
- `piles.length ≤ h ≤ 10⁹`
- `1 ≤ piles[i] ≤ 10⁹`

### Follow-up

Trying `k = 1, 2, 3, …` until one works can take up to 10⁹ attempts. Can you find `k` with about 30?

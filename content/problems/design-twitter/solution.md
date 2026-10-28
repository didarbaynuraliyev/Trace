## Intuition

Store each user's tweets in a list as they arrive, stamped with a global clock. Every list is then sorted by time for free. A news feed is the newest 10 tweets across a handful of such sorted lists: the classic **merge k sorted lists**, stopped after 10 items.

At any moment the next tweet of the feed must be the newest *unread* tweet of one of the sources. So keep exactly one candidate per source, the newest tweet not yet taken, in a max-heap ordered by time. Pop the root into the feed and replace it with the same user's next older tweet.

## Brute force: gather and sort

For `getNewsFeed`, copy every tweet of the user and of all followees into one list, sort it by time and take the first 10. That costs O(T log T) per call, where `T` is the total number of tweets involved, even though only 10 are needed. A user who follows many busy accounts pays for all of their history on every refresh.

## Heap merge

- **State:** `tweets`: user → list of `(time, tweetId)`, oldest first. `following`: user → set of followees. A counter `clock`.
- **postTweet:** append `(clock++, tweetId)` to the poster's list.
- **follow:** if `followerId != followeeId`, add to the set. Sets ignore duplicates for free.
- **unfollow:** remove from the set if the set exists. Removing a missing element is a no-op.
- **getNewsFeed(u):** the sources are `u`'s followees plus `u`. Push each source's last (newest) tweet as `(time, tweetId, user, index)`. While the heap is not empty and the feed has fewer than 10 ids, pop the newest, append its id, and push the tweet at `index - 1` of the same user if it exists.

In the first example, after user 1 follows user 2 and posts 12, the candidates are `12 (time 2)` and `21 (time 1)`. Popping 12 brings in user 1's older `11 (time 0)`. Then 21 and 11 follow: `[12, 21, 11]`.

## Complexity

- **Time:** O(1) for `postTweet`, `follow` and `unfollow`. `getNewsFeed` is O(f log f) to build the heap from `f` sources, plus O(10 log f) for the pops.
- **Space:** O(tweets + follows) for the lists and sets, and O(f) for the heap during a feed.

## Pitfalls

- **Order by posting time, not by tweet id.** Ids are arbitrary; a later tweet may have a smaller id.
- **Don't show users their own tweets by making them follow themselves.** Then `unfollow(u, u)` would hide their own tweets. Add the user as an extra source while building the feed instead.
- **`unfollow` before any `follow`.** The user may have no set yet, so guard against `null`.
- **A feed of one user still needs the 10 cap.** Stop after 10 pops even when candidates remain.

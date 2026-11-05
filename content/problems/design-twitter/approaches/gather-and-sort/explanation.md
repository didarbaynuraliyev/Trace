## How it works

1. Store each user's tweets in `tweets.get(userId)` as `(clock, tweetId)` pairs, and follow relationships in `following.get(followerId)`.
2. On `getNewsFeed(userId)`, build `sources` (`userId` plus all followees) and copy every tweet from every source into a single `merged` list.
3. Sort `merged` by `clock` descending and return the first 10 tweet IDs.

## Complexity

- **Time:** O(1) for `postTweet`, `follow`, and `unfollow`; O(U log U) per `getNewsFeed`, where `U` is the total history length of `userId` and their followees.
- **Space:** O(tweets + follows) overall, plus O(U) temporary memory to copy and sort `merged` on each feed request.

## Compared with the best approach

Partitioning tweets by author avoids scanning posts from unfollowed users, so quiet feeds stay fast. However, following even one prolific account with `10⁴` old tweets forces every `getNewsFeed` call to copy and sort all `10⁴` entries when each per-user list is *already* sorted by time. Merging only the newest unread entry per source with a max-heap caps feed work at O(f log f + 10 log f) regardless of history depth.

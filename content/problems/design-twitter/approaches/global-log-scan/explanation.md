## How it works

1. Append every `(userId, tweetId)` pair onto a single global `List<int[]> allTweets` in posting order—no clock variable is needed because list position *is* chronological order.
2. Maintain `following` as `userId → Set<Integer>`.
3. On `getNewsFeed(userId)`, scan `allTweets` backward from the end, collecting up to 10 tweets whose author is `userId` or in `following.get(userId)`.

## Complexity

- **Time:** O(1) for `postTweet`, `follow`, and `unfollow`; O(T) per `getNewsFeed`, where `T` is the total number of tweets posted across the **entire** platform (up to `3·10⁴` per call).
- **Space:** O(tweets + follows).

## Compared with the best approach

A single global log is the shortest correct implementation and needs neither timestamps nor sorting. Its flaw is scanning posts by strangers: if a user follows nobody and hasn't tweeted, `getNewsFeed` walks all `T` tweets on the site from back to front just to return `[]`. Partitioning tweets per user and merging with a max-heap touches only the user's own followees in O(f log f) time.

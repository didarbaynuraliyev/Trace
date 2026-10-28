Build the core of a tiny social network. Users post short messages identified by a tweet id, follow each other, and read a news feed of recent posts.

Implement the `Twitter` class:

- `Twitter()` starts with no users, tweets or follows.
- `void postTweet(int userId, int tweetId)` records that `userId` posted the tweet `tweetId`. Every call uses a new, unique `tweetId`.
- `List<Integer> getNewsFeed(int userId)` returns the ids of the **10 most recent** tweets posted by `userId` or by anyone `userId` follows, **newest first**. If there are fewer than 10 such tweets, return all of them. A tweet's age is decided by the order of the `postTweet` calls, not by its id.
- `void follow(int followerId, int followeeId)` makes `followerId` follow `followeeId`. Following someone you already follow changes nothing, and **following yourself has no effect**: your own tweets are always in your feed anyway.
- `void unfollow(int followerId, int followeeId)` makes `followerId` stop following `followeeId`. **Unfollowing someone you don't follow is a no-op.**

### Constraints

- `1 ≤ userId, followerId, followeeId ≤ 500`
- `0 ≤ tweetId ≤ 10⁴`, and all tweet ids are unique.
- At most `3·10⁴` calls in total.

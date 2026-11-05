class Twitter {
    private final List<int[]> allTweets = new ArrayList<>();
    private final Map<Integer, Set<Integer>> following = new HashMap<>();

    public Twitter() {
    }

    public void postTweet(int userId, int tweetId) {
        allTweets.add(new int[] {userId, tweetId});
    }

    public List<Integer> getNewsFeed(int userId) {
        Set<Integer> allowed = following.getOrDefault(userId, Set.of());
        List<Integer> feed = new ArrayList<>();
        for (int i = allTweets.size() - 1; i >= 0 && feed.size() < 10; i--) {
            int author = allTweets.get(i)[0];
            if (author == userId || allowed.contains(author)) {
                feed.add(allTweets.get(i)[1]);
            }
        }
        return feed;
    }

    public void follow(int followerId, int followeeId) {
        if (followerId != followeeId) {
            following.computeIfAbsent(followerId, id -> new HashSet<>()).add(followeeId);
        }
    }

    public void unfollow(int followerId, int followeeId) {
        Set<Integer> followees = following.get(followerId);
        if (followees != null) {
            followees.remove(followeeId);
        }
    }
}

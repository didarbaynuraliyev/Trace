class Solution {
    public int lastStoneWeight(int[] stones) {
        List<Integer> pile = new ArrayList<>();
        for (int stone : stones) {
            pile.add(stone);
        }
        Collections.sort(pile);
        while (pile.size() > 1) {
            int heaviest = pile.remove(pile.size() - 1);
            int second = pile.remove(pile.size() - 1);
            int diff = heaviest - second;
            if (diff > 0) {
                int lo = 0;
                int hi = pile.size();
                while (lo < hi) {
                    int mid = (lo + hi) >>> 1;
                    if (pile.get(mid) < diff) {
                        lo = mid + 1;
                    } else {
                        hi = mid;
                    }
                }
                pile.add(lo, diff);
            }
        }
        return pile.isEmpty() ? 0 : pile.get(0);
    }
}

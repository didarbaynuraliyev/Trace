class Solution {
    public boolean isNStraightHand(int[] hand, int groupSize) {
        if (hand.length % groupSize != 0) {
            return false;
        }
        TreeMap<Integer, Integer> count = new TreeMap<>();
        for (int card : hand) {
            count.merge(card, 1, Integer::sum);
        }
        while (!count.isEmpty()) {
            int first = count.firstKey();
            for (int card = first; card < first + groupSize; card++) {
                Integer have = count.get(card);
                if (have == null) {
                    return false;
                }
                if (have == 1) {
                    count.remove(card);
                } else {
                    count.put(card, have - 1);
                }
            }
        }
        return true;
    }
}

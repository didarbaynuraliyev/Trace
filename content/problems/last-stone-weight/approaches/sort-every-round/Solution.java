class Solution {
    public int lastStoneWeight(int[] stones) {
        List<Integer> pile = new ArrayList<>();
        for (int stone : stones) {
            pile.add(stone);
        }
        while (pile.size() > 1) {
            Collections.sort(pile);
            int heaviest = pile.remove(pile.size() - 1);
            int second = pile.remove(pile.size() - 1);
            if (heaviest != second) {
                pile.add(heaviest - second);
            }
        }
        return pile.isEmpty() ? 0 : pile.get(0);
    }
}

class Solution {
    public int minMeetingRooms(int[][] intervals) {
        int rooms = 0;
        for (int[] meeting : intervals) {
            int running = 0;
            for (int[] other : intervals) {
                if (other[0] <= meeting[0] && meeting[0] < other[1]) {
                    running++;
                }
            }
            rooms = Math.max(rooms, running);
        }
        return rooms;
    }
}

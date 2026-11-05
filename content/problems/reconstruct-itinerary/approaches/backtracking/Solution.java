class Solution {
    public List<String> findItinerary(List<List<String>> tickets) {
        Map<String, List<String>> flights = new HashMap<>();
        for (List<String> ticket : tickets) {
            flights.computeIfAbsent(ticket.get(0), airport -> new ArrayList<>()).add(ticket.get(1));
        }
        for (List<String> destinations : flights.values()) {
            Collections.sort(destinations);
        }
        List<String> route = new ArrayList<>();
        route.add("JFK");
        fly("JFK", tickets.size(), flights, route);
        return route;
    }

    private boolean fly(String airport, int left, Map<String, List<String>> flights, List<String> route) {
        if (left == 0) {
            return true;
        }
        List<String> next = flights.getOrDefault(airport, List.of());
        for (int i = 0; i < next.size(); i++) {
            String to = next.remove(i);
            route.add(to);
            if (fly(to, left - 1, flights, route)) {
                return true;
            }
            route.remove(route.size() - 1);
            next.add(i, to);
        }
        return false;
    }
}

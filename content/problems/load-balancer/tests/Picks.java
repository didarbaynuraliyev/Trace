import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;

final class Picks {

    private Picks() {
    }

    static List<String> take(LoadBalancer balancer, int count) {
        List<String> ids = new ArrayList<>();
        for (int i = 0; i < count; i++) ids.add(balancer.next().id());
        return ids;
    }

    static Map<String, Integer> count(LoadBalancer balancer, int calls) {
        Map<String, Integer> counts = new TreeMap<>();
        for (String id : take(balancer, calls)) counts.merge(id, 1, Integer::sum);
        return counts;
    }
}

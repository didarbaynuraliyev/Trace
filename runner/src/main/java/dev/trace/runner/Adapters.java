package dev.trace.runner;

import java.util.List;
import java.util.Map;

final class Adapters {
    private static final java.util.Set<String> STRUCTURES = java.util.Set.of("ListNode", "TreeNode", "Node");

    private Adapters() {
    }

    static Object[] arguments(Map<String, Object> signature, Map<String, Object> spec, Map<String, Object> input, ClassLoader loader) {
        List<Map<String, Object>> params = Jobs.maps(signature.get("params"));
        Map<String, Object> nodeRefs = Jobs.map(spec.get("nodeRefs"));
        Object[] args = new Object[params.size()];
        for (int k = 0; k < args.length; k++) {
            String name = Jobs.text(params.get(k).get("name"), "arg" + k);
            if (!input.containsKey(name)) throw new InvalidInputException("Missing input value for '" + name + "'");
            if (!nodeRefs.containsKey(name)) args[k] = Types.fromJson(input.get(name), Jobs.text(params.get(k).get("type"), ""), loader);
        }
        linkCycle(params, Jobs.map(spec.get("cycle")), input, args);
        resolveNodeRefs(params, nodeRefs, input, args);
        return args;
    }

    static Object output(Map<String, Object> spec, Map<String, Object> signature, Object value, Object[] args) {
        String distinctFrom = Jobs.text(spec.get("distinctFrom"), null);
        if (distinctFrom != null && Reachable.sharesNodes(value, args[index(signature, distinctFrom)])) {
            throw new WrongAnswerException("The answer reuses nodes from the input. It must be a deep copy made of new nodes.");
        }
        if ("nodeValue".equals(spec.get("output"))) return value == null ? null : (long) Reflect.intValue(value);
        String inPlace = Jobs.text(spec.get("inPlace"), null);
        String type = inPlace == null ? Jobs.text(signature.get("returns"), "") : paramType(signature, inPlace);
        return emptyIfMissing(value, type);
    }

    static Object emptyIfMissing(Object value, String type) {
        return value == null && STRUCTURES.contains(type) ? List.of() : value;
    }

    private static String paramType(Map<String, Object> signature, String name) {
        return Jobs.text(Jobs.maps(signature.get("params")).get(index(signature, name)).get("type"), "");
    }

    static int index(Map<String, Object> signature, String name) {
        List<Map<String, Object>> params = Jobs.maps(signature.get("params"));
        for (int k = 0; k < params.size(); k++) {
            if (name.equals(params.get(k).get("name"))) return k;
        }
        throw new SignatureException("Unknown parameter " + name);
    }

    private static void linkCycle(List<Map<String, Object>> params, Map<String, Object> cycle, Map<String, Object> input, Object[] args) {
        if (cycle.isEmpty()) return;
        String list = Jobs.text(cycle.get("list"), "head");
        Object pos = input.get(Jobs.text(cycle.get("pos"), "pos"));
        if (!(pos instanceof Long p)) throw new InvalidInputException("pos must be an integer (-1 for no cycle)");
        for (int k = 0; k < params.size(); k++) {
            if (list.equals(params.get(k).get("name"))) Structures.linkCycle(args[k], (int) (long) p);
        }
    }

    private static void resolveNodeRefs(List<Map<String, Object>> params, Map<String, Object> refs, Map<String, Object> input, Object[] args) {
        for (int k = 0; k < params.size(); k++) {
            String name = Jobs.text(params.get(k).get("name"), "");
            if (!refs.containsKey(name)) continue;
            Object value = input.get(name);
            if (!(value instanceof Long v)) throw new InvalidInputException(name + " must be the value of a node in the tree");
            String treeParam = Jobs.text(refs.get(name), "root");
            for (int t = 0; t < params.size(); t++) {
                if (treeParam.equals(params.get(t).get("name"))) args[k] = Structures.findInTree(args[t], v);
            }
        }
    }
}

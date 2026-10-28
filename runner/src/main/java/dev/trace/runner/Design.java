package dev.trace.runner;

import java.lang.reflect.Constructor;
import java.lang.reflect.Method;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.Map;
import java.util.concurrent.Callable;

final class Design {
    private record Step(Method method, Object[] args) {
    }

    private Design() {
    }

    static Callable<Object> prepare(Class<?> cls, Map<String, Object> design, Map<String, Object> input, ClassLoader loader) {
        List<String> ops = Jobs.strings(input.get("ops"));
        List<Object> args = Jobs.list(input.get("args"));
        if (ops.isEmpty() || ops.size() != args.size()) throw new InvalidInputException("ops and args must be non-empty and the same length");
        if (!ops.get(0).equals(className(design))) throw new InvalidInputException("The first operation must be " + className(design));
        Map<String, Object> ctorSpec = Jobs.map(design.get("constructor"));
        Constructor<?> ctor = constructor(cls, Jobs.list(ctorSpec.get("params")).size());
        Object[] ctorArgs = convert(ctorSpec, args.get(0), loader);
        List<Step> steps = new ArrayList<>();
        for (int i = 1; i < ops.size(); i++) {
            Map<String, Object> methodSpec = methodSpec(design, ops.get(i));
            steps.add(new Step(Invoker.method(cls, methodSpec), convert(methodSpec, args.get(i), loader)));
        }
        return () -> run(ctor, ctorArgs, steps);
    }

    static void validate(Class<?> cls, Map<String, Object> design) {
        constructor(cls, Jobs.list(Jobs.map(design.get("constructor")).get("params")).size());
        for (Map<String, Object> m : Jobs.maps(design.get("methods"))) Invoker.method(cls, m);
    }

    static String className(Map<String, Object> design) {
        return Jobs.text(design.get("className"), "Solution");
    }

    private static List<Object> run(Constructor<?> ctor, Object[] ctorArgs, List<Step> steps) throws Exception {
        List<Object> out = new ArrayList<>();
        Object target = ctor.newInstance(ctorArgs);
        out.add(null);
        for (Step step : steps) {
            Object result = step.method().invoke(target, step.args());
            out.add(step.method().getReturnType() == void.class ? null : Types.toJson(result));
        }
        return out;
    }

    private static Map<String, Object> methodSpec(Map<String, Object> design, String name) {
        for (Map<String, Object> m : Jobs.maps(design.get("methods"))) {
            if (name.equals(m.get("method"))) return m;
        }
        throw new InvalidInputException("Unknown operation " + name);
    }

    private static Object[] convert(Map<String, Object> spec, Object json, ClassLoader loader) {
        List<Map<String, Object>> params = Jobs.maps(spec.get("params"));
        List<?> values = Types.list(json, "arguments");
        if (values.size() != params.size()) {
            throw new InvalidInputException("Expected " + params.size() + " arguments but got " + Json.write(values));
        }
        Object[] args = new Object[params.size()];
        for (int k = 0; k < args.length; k++) args[k] = Types.fromJson(values.get(k), Jobs.text(params.get(k).get("type"), ""), loader);
        return args;
    }

    private static Constructor<?> constructor(Class<?> cls, int count) {
        return Arrays.stream(cls.getDeclaredConstructors())
                .filter(c -> c.getParameterCount() == count)
                .peek(c -> c.setAccessible(true))
                .findFirst()
                .orElseThrow(() -> new SignatureException("Class " + cls.getSimpleName() + " needs a constructor with "
                        + count + " parameter(s)"));
    }
}

package dev.trace.runner;

import java.lang.reflect.Constructor;
import java.lang.reflect.Method;
import java.util.List;
import java.util.Map;
import java.util.concurrent.Callable;
import java.util.stream.Collectors;

final class Invoker {
    private Invoker() {
    }

    static Callable<Object> prepare(Class<?> cls, Map<String, Object> spec, Map<String, Object> input, ClassLoader loader) {
        Map<String, Object> signature = Jobs.map(spec.get("signature"));
        Method method = method(cls, signature);
        Object[] args = arguments(signature, input, loader);
        if ("roundtrip".equals(spec.get("kind"))) return roundtrip(cls, spec, method, args);
        return () -> method.invoke(instance(cls), args);
    }

    static void validate(Class<?> cls, Map<String, Object> spec) {
        method(cls, Jobs.map(spec.get("signature")));
        if ("roundtrip".equals(spec.get("kind"))) method(cls, decodeSignature(spec));
        try {
            cls.getDeclaredConstructor();
        } catch (NoSuchMethodException e) {
            throw new SignatureException("Class " + cls.getSimpleName() + " needs a constructor without arguments");
        }
    }

    static Method method(Class<?> cls, Map<String, Object> signature) {
        String name = Jobs.text(signature.get("method"), "");
        int count = Jobs.list(signature.get("params")).size();
        for (Method m : cls.getDeclaredMethods()) {
            if (m.getName().equals(name) && m.getParameterCount() == count && !m.isSynthetic()) {
                m.setAccessible(true);
                return m;
            }
        }
        throw new SignatureException("Class " + cls.getSimpleName() + " has no method " + describe(signature)
                + ". Keep the method signature from the starter code.");
    }

    static String describe(Map<String, Object> signature) {
        String params = Jobs.maps(signature.get("params")).stream()
                .map(p -> p.get("type") + " " + p.get("name"))
                .collect(Collectors.joining(", "));
        return signature.get("returns") + " " + signature.get("method") + "(" + params + ")";
    }

    private static Callable<Object> roundtrip(Class<?> cls, Map<String, Object> spec, Method encode, Object[] args) {
        Method decode = method(cls, decodeSignature(spec));
        return () -> decode.invoke(instance(cls), encode.invoke(instance(cls), args));
    }

    private static Map<String, Object> decodeSignature(Map<String, Object> spec) {
        return Jobs.map(Jobs.map(spec.get("roundtrip")).get("signature"));
    }

    private static Object[] arguments(Map<String, Object> signature, Map<String, Object> input, ClassLoader loader) {
        List<Map<String, Object>> params = Jobs.maps(signature.get("params"));
        Object[] args = new Object[params.size()];
        for (int k = 0; k < args.length; k++) {
            String name = Jobs.text(params.get(k).get("name"), "arg" + k);
            if (!input.containsKey(name)) throw new InvalidInputException("Missing input value for '" + name + "'");
            args[k] = Types.fromJson(input.get(name), Jobs.text(params.get(k).get("type"), ""), loader);
        }
        return args;
    }

    private static Object instance(Class<?> cls) throws ReflectiveOperationException {
        Constructor<?> c = cls.getDeclaredConstructor();
        c.setAccessible(true);
        return c.newInstance();
    }
}

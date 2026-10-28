package dev.trace.runner;

import java.lang.reflect.Constructor;
import java.lang.reflect.Method;
import java.util.Map;
import java.util.concurrent.Callable;
import java.util.function.UnaryOperator;
import java.util.stream.Collectors;

final class Invoker {
    record Prepared(Callable<Object> call, UnaryOperator<Object> finish) {
        Object runNow() throws Exception {
            return finish.apply(call.call());
        }
    }

    private Invoker() {
    }

    static Prepared prepare(Class<?> cls, Map<String, Object> spec, Map<String, Object> input, ClassLoader loader) {
        if (isDesign(spec)) return new Prepared(Design.prepare(cls, Jobs.map(spec.get("design")), input, loader), UnaryOperator.identity());
        Map<String, Object> signature = Jobs.map(spec.get("signature"));
        Method method = method(cls, signature);
        Object[] args = Adapters.arguments(signature, spec, input, loader);
        if ("roundtrip".equals(spec.get("kind"))) return roundtrip(cls, spec, method, args);
        int inPlace = spec.get("inPlace") instanceof String name ? Adapters.index(signature, name) : -1;
        Callable<Object> call = () -> {
            Object result = method.invoke(instance(cls), args);
            return inPlace >= 0 ? args[inPlace] : result;
        };
        return new Prepared(call, value -> Adapters.output(spec, signature, value, args));
    }

    static void validate(Class<?> cls, Map<String, Object> spec) {
        if (isDesign(spec)) {
            Design.validate(cls, Jobs.map(spec.get("design")));
            return;
        }
        method(cls, Jobs.map(spec.get("signature")));
        if ("roundtrip".equals(spec.get("kind"))) method(cls, decodeSignature(spec));
        try {
            cls.getDeclaredConstructor();
        } catch (NoSuchMethodException e) {
            throw new SignatureException("Class " + cls.getSimpleName() + " needs a constructor without arguments");
        }
    }

    static String className(Map<String, Object> spec) {
        if (isDesign(spec)) return Design.className(Jobs.map(spec.get("design")));
        return Jobs.text(spec.get("className"), "Solution");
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
        return Jobs.text(signature.get("returns"), "void") + " " + signature.get("method") + "(" + params + ")";
    }

    private static boolean isDesign(Map<String, Object> spec) {
        return "design".equals(spec.get("kind"));
    }

    private static Prepared roundtrip(Class<?> cls, Map<String, Object> spec, Method encode, Object[] args) {
        Map<String, Object> decodeSignature = decodeSignature(spec);
        Method decode = method(cls, decodeSignature);
        String type = Jobs.text(decodeSignature.get("returns"), "");
        return new Prepared(() -> decode.invoke(instance(cls), encode.invoke(instance(cls), args)),
                value -> Adapters.emptyIfMissing(value, type));
    }

    private static Map<String, Object> decodeSignature(Map<String, Object> spec) {
        return Jobs.map(Jobs.map(spec.get("roundtrip")).get("signature"));
    }

    private static Object instance(Class<?> cls) throws ReflectiveOperationException {
        Constructor<?> c = cls.getDeclaredConstructor();
        c.setAccessible(true);
        return c.newInstance();
    }
}

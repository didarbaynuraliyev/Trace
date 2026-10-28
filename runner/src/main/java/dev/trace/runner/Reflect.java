package dev.trace.runner;

import java.lang.reflect.Constructor;
import java.lang.reflect.Field;

final class Reflect {
    private Reflect() {
    }

    static Object get(Object target, String name) {
        try {
            return field(target.getClass(), name).get(target);
        } catch (IllegalAccessException e) {
            throw new RunnerException("Cannot read " + name, e);
        }
    }

    static void set(Object target, String name, Object value) {
        try {
            field(target.getClass(), name).set(target, value);
        } catch (IllegalAccessException e) {
            throw new RunnerException("Cannot write " + name, e);
        }
    }

    static boolean hasField(Class<?> cls, String name) {
        try {
            cls.getDeclaredField(name);
            return true;
        } catch (NoSuchFieldException e) {
            return false;
        }
    }

    static Object newNode(Class<?> cls, Object value) {
        if (!(value instanceof Long l)) throw new InvalidInputException("Node values must be integers, got " + Json.write(value));
        try {
            Constructor<?> c = cls.getDeclaredConstructor(int.class);
            c.setAccessible(true);
            return c.newInstance((int) (long) l);
        } catch (ReflectiveOperationException e) {
            throw new SignatureException(cls.getSimpleName() + " needs a constructor taking an int");
        }
    }

    static int intValue(Object node) {
        return ((Number) get(node, "val")).intValue();
    }

    private static Field field(Class<?> cls, String name) {
        try {
            Field f = cls.getDeclaredField(name);
            f.setAccessible(true);
            return f;
        } catch (NoSuchFieldException e) {
            throw new SignatureException(cls.getSimpleName() + " has no field " + name);
        }
    }
}

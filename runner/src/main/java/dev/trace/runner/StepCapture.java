package dev.trace.runner;

import com.sun.jdi.AbsentInformationException;
import com.sun.jdi.ArrayReference;
import com.sun.jdi.ArrayType;
import com.sun.jdi.ClassType;
import com.sun.jdi.Field;
import com.sun.jdi.IncompatibleThreadStateException;
import com.sun.jdi.InvalidStackFrameException;
import com.sun.jdi.LocalVariable;
import com.sun.jdi.Location;
import com.sun.jdi.Method;
import com.sun.jdi.ObjectCollectedException;
import com.sun.jdi.ObjectReference;
import com.sun.jdi.ReferenceType;
import com.sun.jdi.StackFrame;
import com.sun.jdi.StringReference;
import com.sun.jdi.ThreadReference;
import com.sun.jdi.Value;
import com.sun.jdi.VirtualMachine;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

final class StepCapture {
    private static final int FRAMES_WITH_LOCALS = 12;
    private static final int MAX_FRAMES = 60;

    private final VirtualMachine vm;
    private final Set<String> userClasses;
    private ClassType snapType;
    private Method snapMethod;
    private ArrayType objectArray;

    StepCapture(VirtualMachine vm, Set<String> userClasses) {
        this.vm = vm;
        this.userClasses = userClasses;
    }

    Map<String, Object> step(ThreadReference thread, String event, Value returned, ObjectReference exception) {
        try {
            return capture(thread, event, returned, exception);
        } catch (IncompatibleThreadStateException | InvalidStackFrameException | ObjectCollectedException e) {
            return null;
        }
    }

    private Map<String, Object> capture(ThreadReference thread, String event, Value returned, ObjectReference exception)
            throws IncompatibleThreadStateException {
        Roots roots = new Roots();
        List<Map<String, Object>> stack = frames(thread, roots);
        if (stack.isEmpty()) return null;
        Map<String, Object> step = new LinkedHashMap<>();
        step.put("line", stack.get(0).get("line"));
        step.put("event", event);
        Object ret = event.equals("return") ? roots.rep(returned) : null;
        if (exception != null) step.put("exception", describe(exception));
        Map<String, Object> heap = roots.isEmpty() ? Map.of() : heap(thread, roots);
        for (Map<String, Object> frame : stack) {
            if (frame.get("locals") instanceof Map<?, ?>) roots.fillAll(Jobs.map(frame.get("locals")));
        }
        if (event.equals("return")) step.put("ret", roots.fill(ret));
        step.put("stack", stack);
        step.put("heap", heap);
        return step;
    }

    private List<Map<String, Object>> frames(ThreadReference thread, Roots roots) throws IncompatibleThreadStateException {
        List<Map<String, Object>> stack = new ArrayList<>();
        for (StackFrame f : thread.frames()) {
            Location loc = f.location();
            if (!userClasses.contains(loc.declaringType().name())) continue;
            if (stack.size() == MAX_FRAMES) break;
            Map<String, Object> frame = new LinkedHashMap<>();
            frame.put("method", methodName(loc.method()));
            frame.put("line", loc.lineNumber());
            if (stack.size() < FRAMES_WITH_LOCALS) frame.put("locals", locals(f, roots));
            stack.add(frame);
        }
        return stack;
    }

    private Map<String, Object> locals(StackFrame f, Roots roots) {
        Map<String, Object> locals = new LinkedHashMap<>();
        ObjectReference self = f.thisObject();
        if (self != null && hasFields(self.referenceType())) locals.put("this", roots.rep(self));
        try {
            List<LocalVariable> vars = f.visibleVariables();
            Map<LocalVariable, Value> values = f.getValues(vars);
            for (LocalVariable v : vars) locals.put(v.name(), roots.rep(values.get(v)));
        } catch (AbsentInformationException noDebugInfo) {
            locals.put("?", "compiled without debug information");
        }
        return locals;
    }

    private Map<String, Object> heap(ThreadReference thread, Roots roots) {
        try {
            if (!ensureSnap()) return Map.of();
            ArrayReference array = objectArray.newInstance(roots.size());
            array.disableCollection();
            try {
                array.setValues(roots.objects());
                Value json = snapType.invokeMethod(thread, snapMethod, List.of(array), ObjectReference.INVOKE_SINGLE_THREADED);
                Map<String, Object> result = Json.parseObject(((StringReference) json).value());
                roots.resolve(Jobs.list(result.get("roots")));
                return Jobs.map(result.get("heap"));
            } finally {
                array.enableCollection();
            }
        } catch (Exception e) {
            return Map.of();
        }
    }

    private boolean ensureSnap() {
        if (snapType != null) return true;
        List<ReferenceType> snaps = vm.classesByName(Snap.class.getName());
        List<ReferenceType> arrays = vm.classesByName("java.lang.Object[]");
        if (snaps.isEmpty() || arrays.isEmpty()) return false;
        snapType = (ClassType) snaps.get(0);
        snapMethod = snapType.methodsByName("snap").get(0);
        objectArray = (ArrayType) arrays.get(0);
        return true;
    }

    private static String describe(ObjectReference exception) {
        ReferenceType type = exception.referenceType();
        Field field = type.fieldByName("detailMessage");
        Value message = field == null ? null : exception.getValue(field);
        return type.name() + (message instanceof StringReference s ? ": " + s.value() : "");
    }

    private static boolean hasFields(ReferenceType type) {
        return type.fields().stream().anyMatch(f -> !f.isStatic() && !f.isSynthetic());
    }

    private static String methodName(Method m) {
        if (m.isConstructor()) return m.declaringType().name();
        if (m.name().startsWith("lambda$")) return "λ in " + m.name().split("\\$")[1];
        return m.name();
    }
}

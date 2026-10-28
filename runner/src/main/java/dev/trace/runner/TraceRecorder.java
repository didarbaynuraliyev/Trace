package dev.trace.runner;

import com.sun.jdi.AbsentInformationException;
import com.sun.jdi.Location;
import com.sun.jdi.Method;
import com.sun.jdi.ReferenceType;
import com.sun.jdi.VMDisconnectedException;
import com.sun.jdi.VirtualMachine;
import com.sun.jdi.event.BreakpointEvent;
import com.sun.jdi.event.ClassPrepareEvent;
import com.sun.jdi.event.Event;
import com.sun.jdi.event.EventSet;
import com.sun.jdi.event.ExceptionEvent;
import com.sun.jdi.event.MethodExitEvent;
import com.sun.jdi.event.VMDeathEvent;
import com.sun.jdi.event.VMDisconnectEvent;
import com.sun.jdi.request.ClassPrepareRequest;
import com.sun.jdi.request.EventRequestManager;
import com.sun.jdi.request.ExceptionRequest;
import com.sun.jdi.request.MethodExitRequest;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Set;

final class TraceRecorder {
    private final VirtualMachine vm;
    private final Set<String> userClasses;
    private final String[] source;
    private final int maxSteps;
    private final StepCapture capture;
    private final List<Map<String, Object>> steps = new ArrayList<>();
    private String stopReason;

    TraceRecorder(VirtualMachine vm, Set<String> userClasses, String[] source, int maxSteps) {
        this.vm = vm;
        this.userClasses = userClasses;
        this.source = source;
        this.maxSteps = maxSteps;
        this.capture = new StepCapture(vm, userClasses);
    }

    void record(long deadline) throws InterruptedException {
        EventRequestManager erm = vm.eventRequestManager();
        for (String name : userClasses) {
            ClassPrepareRequest request = erm.createClassPrepareRequest();
            request.addClassFilter(name);
            request.enable();
        }
        vm.resume();
        try {
            loop(deadline);
        } catch (VMDisconnectedException programFinished) {
            steps.removeIf(step -> step == null);
        }
    }

    List<Map<String, Object>> steps() {
        return steps;
    }

    String stopReason() {
        return stopReason;
    }

    private void loop(long deadline) throws InterruptedException {
        while (true) {
            long left = deadline - System.currentTimeMillis();
            EventSet events = left > 0 ? vm.eventQueue().remove(left) : null;
            if (events == null) {
                stopReason = "Stopped: the program ran longer than the tracing time limit";
                return;
            }
            for (Event event : events) {
                if (!handle(event)) return;
            }
            events.resume();
        }
    }

    private boolean handle(Event event) {
        if (event instanceof VMDeathEvent || event instanceof VMDisconnectEvent) return false;
        if (event instanceof ClassPrepareEvent e) watch(e.referenceType());
        else if (event instanceof BreakpointEvent e) add(capture.step(e.thread(), "line", null, null));
        else if (event instanceof MethodExitEvent e && isUserMethod(e.method())) {
            add(capture.step(e.thread(), "return", e.returnValue(), null));
        } else if (event instanceof ExceptionEvent e) add(capture.step(e.thread(), "exception", null, e.exception()));
        if (steps.size() < maxSteps) return true;
        stopReason = "Stopped after " + maxSteps + " steps. Try a smaller input.";
        return false;
    }

    private void add(Map<String, Object> step) {
        if (step != null) steps.add(step);
    }

    private void watch(ReferenceType type) {
        EventRequestManager erm = vm.eventRequestManager();
        try {
            for (Location loc : type.allLineLocations()) {
                if (!isImplicitConstructor(loc)) erm.createBreakpointRequest(loc).enable();
            }
        } catch (AbsentInformationException noDebugInfo) {
            return;
        }
        MethodExitRequest exit = erm.createMethodExitRequest();
        exit.addClassFilter(type);
        exit.enable();
        ExceptionRequest thrown = erm.createExceptionRequest(null, true, true);
        thrown.addClassFilter(type);
        thrown.enable();
    }

    private boolean isImplicitConstructor(Location loc) {
        int line = loc.lineNumber();
        boolean onClassLine = line >= 1 && line <= source.length && source[line - 1].contains("class ");
        return loc.method().isConstructor() && onClassLine;
    }

    private static boolean isUserMethod(Method m) {
        return !m.isConstructor() && !m.isStaticInitializer() && !m.isSynthetic() && !m.name().startsWith("lambda$");
    }
}

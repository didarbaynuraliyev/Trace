package dev.trace.runner;

import com.sun.jdi.Bootstrap;
import com.sun.jdi.VirtualMachine;
import com.sun.jdi.connect.Connector;
import com.sun.jdi.connect.LaunchingConnector;
import java.io.File;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.concurrent.TimeUnit;

final class DebugSession {
    private static final int OUTPUT_LIMIT = 16_000;

    private final VirtualMachine vm;
    private final StringBuilder output = new StringBuilder();
    private final List<Thread> drains = new ArrayList<>();

    private DebugSession(VirtualMachine vm) {
        this.vm = vm;
        drain(vm.process().getInputStream());
        drain(vm.process().getErrorStream());
    }

    static DebugSession launch(Path job, Path classes) throws Exception {
        LaunchingConnector connector = Bootstrap.virtualMachineManager().defaultConnector();
        Map<String, Connector.Argument> args = connector.defaultArguments();
        String classpath = classes.toAbsolutePath() + File.pathSeparator + System.getProperty("java.class.path");
        args.get("options").setValue("-Xmx256m -Xss64m -XX:+UseSerialGC -cp " + quote(classpath));
        args.get("main").setValue(TraceTarget.class.getName() + " " + quote(job.toAbsolutePath().toString()));
        return new DebugSession(connector.launch(args));
    }

    VirtualMachine vm() {
        return vm;
    }

    String output() {
        synchronized (output) {
            return output.toString();
        }
    }

    void finish(boolean kill) throws InterruptedException {
        if (kill) {
            try {
                vm.exit(1);
            } catch (RuntimeException alreadyGone) {
                vm.process().destroyForcibly();
            }
        }
        Process process = vm.process();
        if (!process.waitFor(3, TimeUnit.SECONDS)) process.destroyForcibly();
        for (Thread t : drains) t.join(1000);
    }

    private void drain(InputStream in) {
        Thread t = new Thread(() -> copy(in), "trace-output");
        t.setDaemon(true);
        t.start();
        drains.add(t);
    }

    private void copy(InputStream in) {
        byte[] buffer = new byte[4096];
        try (in) {
            for (int n = in.read(buffer); n >= 0; n = in.read(buffer)) append(new String(buffer, 0, n, StandardCharsets.UTF_8));
        } catch (IOException closed) {
            append("");
        }
    }

    private void append(String text) {
        synchronized (output) {
            int room = OUTPUT_LIMIT - output.length();
            if (room > 0) output.append(text, 0, Math.min(room, text.length()));
        }
    }

    private static String quote(String value) {
        return "\"" + value + "\"";
    }
}

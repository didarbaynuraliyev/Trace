package dev.trace.runner;

import java.io.IOException;
import java.nio.file.Path;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.concurrent.Callable;

public final class TraceTarget {
    private TraceTarget() {
    }

    public static void main(String[] args) throws IOException {
        Path job = Path.of(args[0]);
        Map<String, Object> spec = Jobs.readSpec(job);
        Snap.init();
        Map<String, Object> out = new LinkedHashMap<>();
        try {
            Class<?> cls = Class.forName(Invoker.className(spec), false, TraceTarget.class.getClassLoader());
            Callable<Object> call = Invoker.prepare(cls, spec, Jobs.map(spec.get("input")), cls.getClassLoader());
            out.put("result", Types.toJson(call.call()));
        } catch (Throwable t) {
            Throwable cause = Execution.unwrap(t);
            out.put("error", cause instanceof RunnerException ? cause.getMessage() : Results.describe(cause));
            out.put("errorLine", Results.userLine(cause));
            out.put("invalidInput", cause instanceof InvalidInputException || cause instanceof SignatureException);
        }
        Jobs.write(job.resolve("work/target.json"), out);
        System.exit(0);
    }
}

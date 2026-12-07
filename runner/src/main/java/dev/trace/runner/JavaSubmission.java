package dev.trace.runner;

import java.util.Map;

record JavaSubmission(Class<?> cls, ClassLoader loader, Map<String, Object> spec) implements Submission {
    @Override
    public Execution.Outcome run(Map<String, Object> input, long limitMs) throws InterruptedException {
        Invoker.Prepared prepared = Invoker.prepare(cls, spec, input, loader);
        return Execution.run(() -> Types.toJson(prepared.runNow()), limitMs);
    }

    @Override
    public void close() {
    }
}

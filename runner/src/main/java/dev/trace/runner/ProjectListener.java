package dev.trace.runner;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.CopyOnWriteArrayList;
import org.junit.platform.engine.TestExecutionResult;
import org.junit.platform.engine.support.descriptor.ClassSource;
import org.junit.platform.engine.support.descriptor.MethodSource;
import org.junit.platform.launcher.TestExecutionListener;
import org.junit.platform.launcher.TestIdentifier;
import org.junit.platform.launcher.TestPlan;

final class ProjectListener implements TestExecutionListener {
    private static final int STDOUT_LIMIT = 16_384;

    private final ProjectFiles files;
    private final long limitMs;
    private final Output output;
    private final List<Map<String, Object>> reports = new CopyOnWriteArrayList<>();
    private volatile TestPlan plan;
    private volatile TestIdentifier current;
    private volatile long startedAt;
    private volatile ByteArrayOutputStream buffer = new ByteArrayOutputStream();

    ProjectListener(ProjectFiles files, long limitMs) {
        this.files = files;
        this.limitMs = limitMs;
        this.output = new Output();
    }

    OutputStream output() {
        return output;
    }

    List<Map<String, Object>> reports() {
        return List.copyOf(reports);
    }

    long total() {
        TestPlan p = plan;
        return p == null ? 0 : p.countTestIdentifiers(TestIdentifier::isTest);
    }

    Optional<TestIdentifier> running() {
        return Optional.ofNullable(current);
    }

    @Override
    public void testPlanExecutionStarted(TestPlan testPlan) {
        plan = testPlan;
    }

    @Override
    public void executionStarted(TestIdentifier id) {
        if (!id.isTest()) return;
        buffer = new ByteArrayOutputStream();
        output.restart();
        startedAt = System.nanoTime();
        current = id;
    }

    @Override
    public void executionSkipped(TestIdentifier id, String reason) {
        if (id.isTest()) reports.add(base(id, "skipped"));
    }

    @Override
    public void executionFinished(TestIdentifier id, TestExecutionResult result) {
        if (id.isTest()) {
            current = null;
            reports.add(finished(id, result));
        } else if (result.getStatus() == TestExecutionResult.Status.FAILED && id.getSource().orElse(null) instanceof ClassSource) {
            Map<String, Object> report = ProjectReports.report(id.getDisplayName(), groupOf(id), hidden(id), "runtime_error");
            reports.add(ProjectReports.failed(report, result.getThrowable().orElseThrow(), limitMs, files));
        }
    }

    Map<String, Object> interrupted(TestIdentifier id, String status, String error) {
        Map<String, Object> report = base(id, status);
        report.put("timeMs", Results.round((System.nanoTime() - startedAt) / 1e6));
        report.put("error", error);
        reports.add(report);
        return report;
    }

    private Map<String, Object> finished(TestIdentifier id, TestExecutionResult result) {
        Map<String, Object> report = base(id, "passed");
        report.put("timeMs", Results.round((System.nanoTime() - startedAt) / 1e6));
        String stdout = buffer.toString(StandardCharsets.UTF_8);
        if (!stdout.isEmpty()) report.put("stdout", stdout);
        if (result.getStatus() == TestExecutionResult.Status.ABORTED) report.put("status", "skipped");
        Optional<Throwable> error = result.getThrowable();
        if (result.getStatus() == TestExecutionResult.Status.FAILED && error.isPresent()) {
            ProjectReports.failed(report, error.get(), limitMs, files);
        }
        return report;
    }

    private Map<String, Object> base(TestIdentifier id, String status) {
        TestIdentifier parent = parent(id);
        boolean parameterized = parent != null && parent.getSource().orElse(null) instanceof MethodSource;
        String label = parameterized ? parent.getDisplayName() + " " + id.getDisplayName() : id.getDisplayName();
        return ProjectReports.report(label, groupOf(parameterized ? parent : id), hidden(id), status);
    }

    private String groupOf(TestIdentifier id) {
        TestIdentifier parent = parent(id);
        return parent == null || parent.getSource().isEmpty() ? "" : parent.getDisplayName();
    }

    private TestIdentifier parent(TestIdentifier id) {
        TestPlan p = plan;
        return p == null ? null : p.getParent(id).orElse(null);
    }

    private boolean hidden(TestIdentifier id) {
        Object source = id.getSource().orElse(null);
        if (source instanceof MethodSource m) return files.hiddenClass(m.getClassName());
        if (source instanceof ClassSource c) return files.hiddenClass(c.getClassName());
        return false;
    }

    private final class Output extends OutputStream {
        private volatile OutputStream target = OutputStream.nullOutputStream();

        void restart() {
            target = new CappedStream(buffer, STDOUT_LIMIT);
        }

        @Override
        public void write(int b) throws IOException {
            target.write(b);
        }

        @Override
        public void write(byte[] b, int off, int len) throws IOException {
            target.write(b, off, len);
        }
    }
}

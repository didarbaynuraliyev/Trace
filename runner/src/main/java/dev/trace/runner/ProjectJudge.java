package dev.trace.runner;

import java.io.File;
import java.io.PrintStream;
import java.net.URL;
import java.net.URLClassLoader;
import java.nio.charset.StandardCharsets;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.concurrent.atomic.AtomicReference;
import java.util.stream.Collectors;
import org.junit.jupiter.engine.JupiterTestEngine;
import org.junit.platform.engine.discovery.DiscoverySelectors;
import org.junit.platform.launcher.LauncherDiscoveryRequest;
import org.junit.platform.launcher.TestIdentifier;
import org.junit.platform.launcher.core.LauncherConfig;
import org.junit.platform.launcher.core.LauncherDiscoveryRequestBuilder;
import org.junit.platform.launcher.core.LauncherFactory;

final class ProjectJudge {
    static final String KIND = "project";
    private static final long RUN_LIMIT_MS = 20_000;
    private static final long STACK_BYTES = 256L << 20;
    private static final long DEFAULT_LIMIT_MS = 2000;
    private static final List<String> PASSING = List.of("passed", "skipped");

    private final Path job;
    private final String mode;
    private final long limitMs;
    private final ProjectFiles files;

    private ProjectJudge(Path job, Map<String, Object> spec, ProjectFiles files) {
        this.job = job;
        this.mode = Jobs.text(spec.get("mode"), "run");
        this.limitMs = Jobs.number(spec.get("timeLimitMs"), DEFAULT_LIMIT_MS);
        this.files = files;
    }

    static Judge.Outcome run(Path job, Map<String, Object> spec) throws Exception {
        ProjectFiles files = ProjectFiles.of(job);
        return new ProjectJudge(job, spec, files).judge();
    }

    private Judge.Outcome judge() throws Exception {
        Workspace.Compiled build = Workspace.compileProject(files.folders(job), job.resolve("work"));
        if (!build.ok()) return new Judge.Outcome(Results.compileError(build.errors()), false);
        if (files.testClasses().isEmpty()) return new Judge.Outcome(Results.failure("internal_error", "This exercise has no tests"), false);
        URL out = build.out().toUri().toURL();
        try (URLClassLoader loader = new URLClassLoader(new URL[]{out}, ProjectJudge.class.getClassLoader())) {
            List<Class<?>> classes = new ArrayList<>();
            for (String name : files.testClasses()) classes.add(Class.forName(name, false, loader));
            ProjectListener listener = new ProjectListener(files, limitMs);
            boolean finished = execute(classes, listener, loader);
            return new Judge.Outcome(summary(listener), !finished);
        }
    }

    private boolean execute(List<Class<?>> classes, ProjectListener listener, ClassLoader loader) throws InterruptedException {
        AtomicReference<Throwable> error = new AtomicReference<>();
        Thread worker = new Thread(null, () -> launch(classes, listener, error), "tests", STACK_BYTES);
        worker.setDaemon(true);
        worker.setContextClassLoader(loader);
        PrintStream original = System.out;
        System.setOut(new PrintStream(listener.output(), true, StandardCharsets.UTF_8));
        try {
            worker.start();
            worker.join(RUN_LIMIT_MS);
        } finally {
            System.setOut(original);
        }
        if (worker.isAlive()) {
            String message = "The whole run took longer than " + RUN_LIMIT_MS / 1000 + " s, so it was stopped here";
            listener.running().ifPresent(id -> listener.interrupted(id, "time_limit", message));
            return false;
        }
        if (error.get() != null) unfinished(listener, error.get());
        return true;
    }

    private void unfinished(ProjectListener listener, Throwable error) {
        TestIdentifier id = listener.running().orElse(null);
        if (id == null) throw new RunnerException("The test run failed: " + Results.describe(error));
        Map<String, Object> report = listener.interrupted(id, "runtime_error", Results.describe(error));
        Map<String, Object> at = ProjectReports.location(error, files);
        if (at != null) report.putAll(at);
    }

    private void launch(List<Class<?>> classes, ProjectListener listener, AtomicReference<Throwable> error) {
        try {
            LauncherFactory.create(config()).execute(request(classes), listener);
        } catch (Throwable t) {
            error.set(t);
        }
    }

    private LauncherDiscoveryRequest request(List<Class<?>> classes) {
        return LauncherDiscoveryRequestBuilder.request()
                .selectors(classes.stream().map(DiscoverySelectors::selectClass).toList())
                .enableImplicitConfigurationParameters(false)
                .configurationParameters(Map.of(
                        "junit.jupiter.execution.timeout.default", limitMs + " ms",
                        "junit.jupiter.execution.timeout.thread.mode.default", "SEPARATE_THREAD",
                        "junit.jupiter.displayname.generator.default", "org.junit.jupiter.api.DisplayNameGenerator$Simple",
                        "junit.jupiter.testclass.order.default", "org.junit.jupiter.api.ClassOrderer$DisplayName",
                        "junit.jupiter.testmethod.order.default", SourceOrder.class.getName(),
                        SourceOrder.FOLDERS, sourceFolders()))
                .build();
    }

    private String sourceFolders() {
        return files.folders(job).stream().map(Path::toString).collect(Collectors.joining(File.pathSeparator));
    }

    private static LauncherConfig config() {
        return LauncherConfig.builder()
                .enableTestEngineAutoRegistration(false)
                .enableLauncherSessionListenerAutoRegistration(false)
                .enableLauncherDiscoveryListenerAutoRegistration(false)
                .enablePostDiscoveryFilterAutoRegistration(false)
                .enableTestExecutionListenerAutoRegistration(false)
                .addTestEngines(new JupiterTestEngine())
                .build();
    }

    private Map<String, Object> summary(ProjectListener listener) {
        List<Map<String, Object>> reports = listener.reports();
        String status = reports.stream().map(r -> Jobs.text(r.get("status"), ""))
                .filter(s -> !PASSING.contains(s)).findFirst().orElse("accepted");
        int total = (int) Math.max(listener.total(), reports.size());
        return Results.summary(mode, status, reports, total);
    }
}

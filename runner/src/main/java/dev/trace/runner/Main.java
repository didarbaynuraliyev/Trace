package dev.trace.runner;

import java.nio.file.Path;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

public final class Main {
    private static final Logger log = LoggerFactory.getLogger(Main.class);

    private Main() {
    }

    public static void main(String[] args) {
        if (args.length < 2) {
            log.error("Usage: (judge | trace | verify) <directory> [--fill], or check <problem directory> <Solution.java>");
            Runtime.getRuntime().halt(2);
        }
        Path dir = Path.of(args[1]).toAbsolutePath();
        int code;
        try {
            code = args[0].equals("check") && args.length > 2
                    ? Verify.check(dir, Path.of(args[2]).toAbsolutePath())
                    : dispatch(args[0], dir, List.of(args).contains("--fill"));
        } catch (Throwable t) {
            code = fail(args[0], dir, t);
        }
        System.out.flush();
        Runtime.getRuntime().halt(code);
    }

    private static int dispatch(String command, Path dir, boolean fill) throws Exception {
        return switch (command) {
            case "judge" -> {
                Jobs.write(dir.resolve("result.json"), Judge.run(dir).result());
                yield 0;
            }
            case "trace" -> {
                Jobs.write(dir.resolve("result.json"), TraceDebugger.run(dir));
                yield 0;
            }
            case "verify" -> Verify.run(dir, fill);
            default -> throw new RunnerException("Unknown command " + command);
        };
    }

    private static int fail(String command, Path dir, Throwable t) {
        log.error("{} failed for {}", command, dir, t);
        if (command.equals("verify") || command.equals("check")) return 1;
        try {
            Jobs.write(dir.resolve("result.json"), Results.failure("internal_error", Results.describe(t)));
        } catch (Exception e) {
            log.error("Could not write result", e);
        }
        return 1;
    }
}

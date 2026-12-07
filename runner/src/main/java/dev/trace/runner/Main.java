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
            log.error("Usage: (judge | trace | verify) <directory> [--fill] [--language <id>], or check <problem directory> <solution file>");
            Runtime.getRuntime().halt(2);
        }
        Path dir = Path.of(args[1]).toAbsolutePath();
        int code;
        try {
            code = args[0].equals("check") && args.length > 2
                    ? Verify.check(dir, Path.of(args[2]).toAbsolutePath())
                    : dispatch(args[0], dir, List.of(args));
        } catch (Throwable t) {
            code = fail(args[0], dir, t);
        }
        System.out.flush();
        Runtime.getRuntime().halt(code);
    }

    private static int dispatch(String command, Path dir, List<String> args) throws Exception {
        return switch (command) {
            case "judge" -> {
                Jobs.write(dir.resolve("result.json"), Judge.run(dir).result());
                yield 0;
            }
            case "trace" -> {
                Jobs.write(dir.resolve("result.json"), TraceDebugger.run(dir));
                yield 0;
            }
            case "verify" -> Verify.run(dir, args.contains("--fill"), language(args));
            default -> throw new RunnerException("Unknown command " + command);
        };
    }

    private static Language language(List<String> args) {
        int at = args.indexOf("--language");
        return at >= 0 && at + 1 < args.size() ? Language.of(args.get(at + 1)) : Language.JAVA;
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

package dev.trace;

import com.zaxxer.hikari.HikariDataSource;
import dev.trace.config.DataSourceConfig;
import dev.trace.config.RunnerMode;
import dev.trace.config.TraceProperties;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.SQLException;
import java.sql.Statement;
import java.time.Duration;
import java.util.Map;
import org.springframework.core.io.ClassPathResource;
import org.springframework.jdbc.datasource.init.ResourceDatabasePopulator;

public final class TestHome {
    public static final String TWO_SUM_JAVA = "class Solution { int[] twoSum(int[] nums, int target) { return null; } }";
    public static final String TWO_SUM_PYTHON = "class Solution:\n    def two_sum(self, nums, target):\n        return []\n";
    public static final String OLDER_NOTES = "carol's notes from before languages";

    private static final String ROADMAP = """
            {"categories": [{"id": "basics", "title": "Basics", "summary": "", "problems": [
              {"slug": "two-sum", "title": "Two Sum", "difficulty": "easy"},
              {"slug": "reverse-list", "title": "Reverse List", "difficulty": "easy"},
              {"slug": "pool", "title": "Pool", "difficulty": "medium"},
              {"slug": "coming-soon", "title": "Coming Soon", "difficulty": "hard"}
            ]}]}
            """;
    private static final String TWO_SUM_META = """
            {"pattern": "Hash map", "complexity": {"time": "O(n)", "space": "O(n)"},
             "signature": {"method": "twoSum", "params": [{"name": "nums", "type": "int[]"}, {"name": "target", "type": "int"}],
                           "returns": "int[]"},
             "approaches": [{"id": "brute-force", "title": "Brute force", "time": "O(n²)", "space": "O(1)", "tle": true}]}
            """;
    private static final String REVERSE_META = """
            {"signature": {"method": "reverseList", "params": [{"name": "head", "type": "ListNode"}], "returns": "ListNode"},
             "supportClasses": ["ListNode"]}
            """;
    private static final String TESTS = """
            {"examples": [{"input": {"nums": [2, 7], "target": 9}, "expected": [0, 1]}], "hidden": []}
            """;

    private TestHome() {
    }

    public static TraceProperties properties(Path home, RunnerMode mode) {
        return new TraceProperties(home.toString(), new TraceProperties.Runner(
                mode, "trace-runner", Duration.ofSeconds(30), Duration.ofSeconds(45), 2, 20));
    }

    public static HikariDataSource database(TraceProperties properties) {
        try {
            HikariDataSource dataSource = (HikariDataSource) new DataSourceConfig().dataSource(properties);
            new ResourceDatabasePopulator(new ClassPathResource("schema.sql")).execute(dataSource);
            return dataSource;
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }

    public static Path withNoProblems() {
        try {
            Path home = Files.createTempDirectory("trace-test");
            Path content = Files.createDirectories(home.resolve("content"));
            Files.writeString(content.resolve("roadmap.json"), "{\"categories\":[]}");
            return home;
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }

    public static Path withProblems() {
        try {
            Path home = Files.createTempDirectory("trace-test");
            Path problems = Files.createDirectories(home.resolve("content/problems"));
            Files.writeString(home.resolve("content/roadmap.json"), ROADMAP);
            twoSum(problems.resolve("two-sum"));
            write(problems.resolve("reverse-list"), Map.of("meta.json", REVERSE_META, "tests.json", TESTS,
                    "Solution.java", "class Solution { ListNode reverseList(ListNode head) { return head; } }"));
            pool(problems.resolve("pool"));
            return home;
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }

    public static Path withOlderDatabase() {
        Path home = withNoProblems();
        try {
            Path data = Files.createDirectories(home.resolve("data"));
            try (Connection db = DriverManager.getConnection("jdbc:sqlite:" + data.resolve("trace.db"));
                 Statement sql = db.createStatement()) {
                OlderSchema.create(sql);
                sql.execute("INSERT INTO progress (user_id, slug, status, notes, updated_at) "
                        + "VALUES ('carol', 'two-sum', 'attempted', '" + OLDER_NOTES.replace("'", "''") + "', '2026-11-30T10:00Z')");
                sql.execute("INSERT INTO attempts (user_id, slug, status, passed, total, runtime_ms, code, created_at) "
                        + "VALUES ('carol', 'two-sum', 'wrong_answer', 1, 3, 2.0, 'class Solution {}', '2026-11-30T10:00Z')");
            }
            return home;
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        } catch (SQLException e) {
            throw new IllegalStateException(e);
        }
    }

    private static void twoSum(Path dir) throws IOException {
        write(dir, Map.of("meta.json", TWO_SUM_META, "tests.json", TESTS, "problem.md", "Find two numbers.",
                "solution.md", "## Intuition", "Solution.java", TWO_SUM_JAVA, "solution.py", TWO_SUM_PYTHON,
                "Generator.java", "class Generator {}"));
        write(dir.resolve("approaches/brute-force"), Map.of("Solution.java", "class Solution { /* every pair */ }",
                "explanation.md", "Check every pair."));
    }

    private static void pool(Path dir) throws IOException {
        write(dir, Map.of("meta.json", "{\"kind\": \"project\", \"timeLimitMs\": 5000, \"files\": [\"Pool.java\", \"PoolTest.java\"]}",
                "solution.md", "Share the connections.", "problem.md", "Write Pool.java with synchronized methods."));
        write(dir.resolve("python"), Map.of("problem.md", "Write pool.py with a lock."));
        write(dir.resolve("starter"), Map.of("Pool.java", "class Pool {}"));
        write(dir.resolve("tests"), Map.of("PoolTest.java", "class PoolTest {}"));
        write(dir.resolve("hidden"), Map.of("PoolHiddenTest.java", "class PoolHiddenTest {}"));
        write(dir.resolve("solution"), Map.of("Pool.java", "class Pool { int size; }"));
        write(dir.resolve("python/starter"), Map.of("pool.py", "class Pool:\n    pass\n", "notes.md", "not code"));
        write(dir.resolve("python/tests"), Map.of("test_pool.py", "def test_pool(): pass\n"));
        write(dir.resolve("python/hidden"), Map.of("test_pool_hidden.py", "def test_hidden(): pass\n"));
        write(dir.resolve("python/solution"), Map.of("pool.py", "class Pool:\n    size = 0\n"));
    }

    private static void write(Path dir, Map<String, String> files) throws IOException {
        Files.createDirectories(dir);
        for (Map.Entry<String, String> file : files.entrySet()) Files.writeString(dir.resolve(file.getKey()), file.getValue());
    }

    public static final class OlderSchema {
        private OlderSchema() {
        }

        public static void create(Statement sql) throws SQLException {
            sql.execute("""
                    CREATE TABLE progress (
                        user_id TEXT NOT NULL, slug TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'new', code TEXT, notes TEXT,
                        hints_revealed INTEGER NOT NULL DEFAULT 0, solution_viewed INTEGER NOT NULL DEFAULT 0,
                        solved_clean INTEGER NOT NULL DEFAULT 0, time_spent_sec INTEGER NOT NULL DEFAULT 0,
                        first_solved_at TEXT, updated_at TEXT, PRIMARY KEY (user_id, slug))
                    """);
            sql.execute("""
                    CREATE TABLE attempts (
                        id INTEGER PRIMARY KEY AUTOINCREMENT, user_id TEXT NOT NULL, slug TEXT NOT NULL, status TEXT NOT NULL,
                        passed INTEGER, total INTEGER, runtime_ms REAL, code TEXT NOT NULL, created_at TEXT NOT NULL)
                    """);
            sql.execute("CREATE INDEX attempts_by_user_and_slug ON attempts (user_id, slug, created_at)");
        }
    }
}

package dev.trace.progress;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.zaxxer.hikari.HikariDataSource;
import dev.trace.TestHome;
import java.nio.file.Path;
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.SQLException;
import java.sql.Statement;
import java.util.List;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.core.io.ClassPathResource;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.jdbc.datasource.DataSourceTransactionManager;
import org.springframework.jdbc.datasource.init.ResourceDatabasePopulator;
import org.springframework.transaction.support.TransactionTemplate;

class ProgressLanguageMigrationTest {
    @TempDir
    private Path dir;

    private HikariDataSource dataSource;
    private JdbcClient jdbc;

    @AfterEach
    void tearDown() {
        if (dataSource != null) dataSource.close();
    }

    private ProgressLanguageMigration open(SqlSetup setup) throws SQLException {
        String url = "jdbc:sqlite:" + dir.resolve("trace.db");
        try (Connection db = DriverManager.getConnection(url); Statement sql = db.createStatement()) {
            setup.run(sql);
        }
        dataSource = new HikariDataSource();
        dataSource.setJdbcUrl(url);
        dataSource.setMaximumPoolSize(1);
        new ResourceDatabasePopulator(new ClassPathResource("schema.sql")).execute(dataSource);
        jdbc = JdbcClient.create(dataSource);
        return new ProgressLanguageMigration(jdbc, new TransactionTemplate(new DataSourceTransactionManager(dataSource)));
    }

    private static void olderDatabase(Statement sql) throws SQLException {
        TestHome.OlderSchema.create(sql);
        sql.execute("INSERT INTO progress (user_id, slug, status, code, notes, hints_revealed, solved_clean, time_spent_sec) "
                + "VALUES ('ana', 'two-sum', 'solved', 'class Solution {}', 'hash map', 2, 1, 300)");
        sql.execute("INSERT INTO progress (user_id, slug, status) VALUES ('ben', 'three-sum', 'attempted')");
        sql.execute("INSERT INTO attempts (user_id, slug, status, code, created_at) "
                + "VALUES ('ana', 'two-sum', 'accepted', 'class Solution {}', '2026-11-30T10:00Z')");
    }

    private List<String> columns(String table) {
        return jdbc.sql("SELECT name FROM pragma_table_info('" + table + "')").query(String.class).list();
    }

    private interface SqlSetup {
        void run(Statement sql) throws SQLException;
    }

    @Nested
    class Migrate {
        @Test
        void givesEverySavedRowTheJavaLanguageAndKeepsItsData() throws SQLException {
            open(ProgressLanguageMigrationTest::olderDatabase).migrate();

            ProgressRecord ana = new ProgressRepository(jdbc).find("ana", "two-sum", "java").orElseThrow();
            assertThat(ana.status()).isEqualTo("solved");
            assertThat(ana.code()).isEqualTo("class Solution {}");
            assertThat(ana.notes()).isEqualTo("hash map");
            assertThat(ana.hintsRevealed()).isEqualTo(2);
            assertThat(ana.solvedClean()).isTrue();
            assertThat(ana.timeSpentSec()).isEqualTo(300);
            assertThat(new ProgressRepository(jdbc).findAll("ben", "java")).hasSize(1);
        }

        @Test
        void letsTheSameProblemBeSavedInAnotherLanguage() throws SQLException {
            open(ProgressLanguageMigrationTest::olderDatabase).migrate();

            new ProgressRepository(jdbc).recordRun("ana", "two-sum", "python", "class Solution: pass", "2026-12-07T10:00Z");

            assertThat(new ProgressRepository(jdbc).find("ana", "two-sum", "python")).isPresent();
            assertThat(new ProgressRepository(jdbc).find("ana", "two-sum", "java").orElseThrow().code()).isEqualTo("class Solution {}");
        }

        @Test
        void givesEveryEarlierAttemptTheJavaLanguage() throws SQLException {
            open(ProgressLanguageMigrationTest::olderDatabase).migrate();

            assertThat(new AttemptRepository(jdbc).findLatest("ana", "two-sum", "java", 20)).singleElement()
                    .satisfies(a -> assertThat(a.language()).isEqualTo("java"));
        }

        @Test
        void leavesAnUpToDateDatabaseAlone() throws SQLException {
            ProgressLanguageMigration migration = open(sql -> { });
            new ProgressRepository(jdbc).recordRun("ana", "two-sum", "python", "class Solution: pass", "2026-12-07T10:00Z");

            migration.migrate();
            migration.migrate();

            assertThat(new ProgressRepository(jdbc).find("ana", "two-sum", "python")).isPresent();
            assertThat(columns("progress")).contains("language");
        }

        @Test
        void changesNothingWhenAStepFails() throws SQLException {
            ProgressLanguageMigration migration = open(ProgressLanguageMigrationTest::olderDatabase);
            jdbc.sql("DROP TABLE attempts").update();

            assertThatThrownBy(migration::migrate).isInstanceOf(RuntimeException.class);

            assertThat(columns("progress")).doesNotContain("language");
            assertThat(jdbc.sql("SELECT notes FROM progress WHERE user_id = 'ana'").query(String.class).single()).isEqualTo("hash map");
        }
    }
}

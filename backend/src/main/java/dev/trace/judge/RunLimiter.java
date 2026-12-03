package dev.trace.judge;

import dev.trace.common.TooManyRunsException;
import dev.trace.config.TraceProperties;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.HashMap;
import java.util.HashSet;
import java.util.Map;
import java.util.Set;
import org.springframework.stereotype.Component;

@Component
public class RunLimiter {
    static final Duration WINDOW = Duration.ofMinutes(1);
    static final String STILL_RUNNING = "Your last run is still going. Wait for it to finish, then try again.";
    private static final int SWEEP_AT = 1_000;

    private final Clock clock;
    private final int perMinute;
    private final Map<String, Deque<Instant>> recent = new HashMap<>();
    private final Set<String> running = new HashSet<>();

    public RunLimiter(TraceProperties properties, Clock clock) {
        this.clock = clock;
        this.perMinute = Math.max(1, properties.runner().runsPerMinute());
    }

    public synchronized void start(String caller) {
        if (running.contains(caller)) throw new TooManyRunsException(STILL_RUNNING);
        Instant now = clock.instant();
        Deque<Instant> starts = recent.computeIfAbsent(caller, key -> new ArrayDeque<>());
        forgetOld(starts, now);
        if (starts.size() >= perMinute) throw new TooManyRunsException(tooMany(starts.getFirst(), now));
        starts.addLast(now);
        running.add(caller);
        if (recent.size() > SWEEP_AT) sweep(now);
    }

    public synchronized void finish(String caller) {
        running.remove(caller);
    }

    synchronized int tracked() {
        return recent.size();
    }

    private void sweep(Instant now) {
        recent.entrySet().removeIf(entry -> {
            forgetOld(entry.getValue(), now);
            return entry.getValue().isEmpty() && !running.contains(entry.getKey());
        });
    }

    private static void forgetOld(Deque<Instant> starts, Instant now) {
        Instant cutoff = now.minus(WINDOW);
        while (!starts.isEmpty() && !starts.getFirst().isAfter(cutoff)) starts.removeFirst();
    }

    private String tooMany(Instant oldest, Instant now) {
        long millis = Duration.between(now, oldest.plus(WINDOW)).toMillis();
        long seconds = Math.max(1, (millis + 999) / 1000);
        return "You have run code " + perMinute + " times in the last minute. Try again in " + seconds + " seconds.";
    }
}

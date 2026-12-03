package dev.trace.judge;

import dev.trace.account.CurrentAccount;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.HandlerInterceptor;

@Component
@RequiredArgsConstructor
public class RunLimitInterceptor implements HandlerInterceptor {
    public static final List<String> PATHS = List.of("/api/problems/*/run", "/api/problems/*/submit", "/api/problems/*/trace");
    private static final String CALLER = RunLimitInterceptor.class.getName() + ".caller";

    private final RunLimiter limiter;
    private final CurrentAccount account;

    @Override
    public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler) {
        String caller = account.id().map(id -> "account:" + id).orElseGet(() -> "address:" + request.getRemoteAddr());
        limiter.start(caller);
        request.setAttribute(CALLER, caller);
        return true;
    }

    @Override
    public void afterCompletion(HttpServletRequest request, HttpServletResponse response, Object handler, Exception ex) {
        if (request.getAttribute(CALLER) instanceof String caller) limiter.finish(caller);
    }
}

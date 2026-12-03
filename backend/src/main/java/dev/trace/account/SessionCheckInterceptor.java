package dev.trace.account;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.HandlerInterceptor;

@Component
@RequiredArgsConstructor
public class SessionCheckInterceptor implements HandlerInterceptor {
    public static final List<String> PATHS = List.of("/api/problems/*/run", "/api/problems/*/submit", "/api/problems/*/progress");

    private final SessionCheck sessionCheck;

    @Override
    public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler) {
        sessionCheck.confirm(request.getHeader(SessionCheck.HEADER));
        return true;
    }
}

package dev.trace.judge;

import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;

final class ForwardedCaller {
    private static final String CSRF_COOKIE = "TRACE_XSRF=";

    private final HttpClient http = HttpClient.newHttpClient();
    private final String base;
    private final String csrf;

    ForwardedCaller(int port) throws IOException, InterruptedException {
        this.base = "http://127.0.0.1:" + port + "/practice/api";
        this.csrf = csrfToken();
    }

    int traceFrom(String forwardedFor) throws IOException, InterruptedException {
        HttpRequest request = HttpRequest.newBuilder(URI.create(base + "/problems/two-sum/trace"))
                .header("Content-Type", "application/json")
                .header("Cookie", CSRF_COOKIE + csrf)
                .header("X-XSRF-TOKEN", csrf)
                .header("X-Forwarded-For", forwardedFor)
                .POST(HttpRequest.BodyPublishers.ofString("{}"))
                .build();
        return http.send(request, HttpResponse.BodyHandlers.discarding()).statusCode();
    }

    private String csrfToken() throws IOException, InterruptedException {
        HttpRequest me = HttpRequest.newBuilder(URI.create(base + "/me")).build();
        return http.send(me, HttpResponse.BodyHandlers.discarding()).headers().allValues("Set-Cookie").stream()
                .filter(cookie -> cookie.startsWith(CSRF_COOKIE))
                .map(cookie -> cookie.substring(CSRF_COOKIE.length(), cookie.indexOf(';')))
                .findFirst()
                .orElseThrow();
    }
}

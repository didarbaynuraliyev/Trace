package dev.trace.account;

import static java.nio.charset.StandardCharsets.UTF_8;

import com.nimbusds.jose.JOSEException;
import com.nimbusds.jose.JWSAlgorithm;
import com.nimbusds.jose.JWSHeader;
import com.nimbusds.jose.crypto.RSASSASigner;
import com.nimbusds.jose.jwk.JWKSet;
import com.nimbusds.jose.jwk.RSAKey;
import com.nimbusds.jose.jwk.gen.RSAKeyGenerator;
import com.nimbusds.jwt.JWTClaimsSet;
import com.nimbusds.jwt.SignedJWT;
import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.net.InetSocketAddress;
import java.net.URLDecoder;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Instant;
import java.util.Base64;
import java.util.Date;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

final class FakeAccounts implements AutoCloseable {
    static final String CLIENT_ID = "trace";
    static final String SECRET = "test-secret";
    private static final String ENDPOINTS = "/realms/prep/protocol/openid-connect/";

    private record Grant(String nonce, String challenge, String subject, String email) {
    }

    private final HttpServer server;
    private final RSAKey key;
    private final Map<String, Grant> grants = new ConcurrentHashMap<>();
    private volatile String issuerClaim;

    private FakeAccounts(HttpServer server, RSAKey key) {
        this.server = server;
        this.key = key;
        this.issuerClaim = issuer();
        server.createContext(ENDPOINTS + "token", this::token);
        server.createContext(ENDPOINTS + "certs", exchange -> respond(exchange, 200, new JWKSet(key.toPublicJWK()).toString()));
    }

    static FakeAccounts start() {
        try {
            HttpServer server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
            FakeAccounts accounts = new FakeAccounts(server, new RSAKeyGenerator(2048).keyID("test").generate());
            server.start();
            return accounts;
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        } catch (JOSEException e) {
            throw new IllegalStateException(e);
        }
    }

    String issuer() {
        return "http://127.0.0.1:" + server.getAddress().getPort() + "/realms/prep";
    }

    void signTokensAs(String issuer) {
        issuerClaim = issuer;
    }

    String approve(String nonce, String challenge, String subject, String email) {
        String code = UUID.randomUUID().toString();
        grants.put(code, new Grant(nonce, challenge, subject, email));
        return code;
    }

    @Override
    public void close() {
        server.stop(0);
    }

    private void token(HttpExchange exchange) throws IOException {
        Map<String, String> form = form(new String(exchange.getRequestBody().readAllBytes(), UTF_8));
        Grant grant = grants.remove(form.getOrDefault("code", ""));
        boolean valid = grant != null
                && "authorization_code".equals(form.get("grant_type"))
                && basicAuth().equals(exchange.getRequestHeaders().getFirst("Authorization"))
                && grant.challenge().equals(s256(form.getOrDefault("code_verifier", "")));
        if (!valid) {
            respond(exchange, 400, "{\"error\":\"invalid_grant\"}");
            return;
        }
        respond(exchange, 200, """
                {"access_token":"access","token_type":"Bearer","expires_in":300,"scope":"openid email","id_token":"%s"}
                """.formatted(idToken(grant)));
    }

    private String idToken(Grant grant) {
        Instant now = Instant.now();
        JWTClaimsSet claims = new JWTClaimsSet.Builder()
                .issuer(issuerClaim)
                .subject(grant.subject())
                .audience(CLIENT_ID)
                .claim("azp", CLIENT_ID)
                .claim("nonce", grant.nonce())
                .claim("email", grant.email())
                .issueTime(Date.from(now))
                .expirationTime(Date.from(now.plusSeconds(300)))
                .build();
        SignedJWT token = new SignedJWT(new JWSHeader.Builder(JWSAlgorithm.RS256).keyID(key.getKeyID()).build(), claims);
        try {
            token.sign(new RSASSASigner(key));
        } catch (JOSEException e) {
            throw new IllegalStateException(e);
        }
        return token.serialize();
    }

    private static String basicAuth() {
        return "Basic " + Base64.getEncoder().encodeToString((CLIENT_ID + ":" + SECRET).getBytes(UTF_8));
    }

    private static String s256(String verifier) {
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256").digest(verifier.getBytes(UTF_8));
            return Base64.getUrlEncoder().withoutPadding().encodeToString(digest);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }

    private static Map<String, String> form(String body) {
        Map<String, String> values = new HashMap<>();
        for (String pair : body.split("&")) {
            String[] parts = pair.split("=", 2);
            if (parts.length == 2) values.put(URLDecoder.decode(parts[0], UTF_8), URLDecoder.decode(parts[1], UTF_8));
        }
        return values;
    }

    private static void respond(HttpExchange exchange, int status, String body) throws IOException {
        byte[] bytes = body.getBytes(UTF_8);
        exchange.getResponseHeaders().set("Content-Type", "application/json");
        exchange.sendResponseHeaders(status, bytes.length);
        try (var out = exchange.getResponseBody()) {
            out.write(bytes);
        }
    }
}

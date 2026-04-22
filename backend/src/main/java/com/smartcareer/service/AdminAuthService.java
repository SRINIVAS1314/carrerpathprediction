package com.smartcareer.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

import static org.springframework.http.HttpStatus.UNAUTHORIZED;

@Service
public class AdminAuthService {

    private final String adminUsername;
    private final String adminPassword;
    private final long tokenTtlMs;
    private final Map<String, Instant> validTokens = new ConcurrentHashMap<>();

    public AdminAuthService(
            @Value("${app.admin.username:admin}") String adminUsername,
            @Value("${app.admin.password:admin123}") String adminPassword,
            @Value("${app.admin.token-ttl-ms:28800000}") long tokenTtlMs
    ) {
        this.adminUsername = adminUsername;
        this.adminPassword = adminPassword;
        this.tokenTtlMs = tokenTtlMs;
    }

    public String login(String username, String password) {
        if (!adminUsername.equals(username) || !adminPassword.equals(password)) {
            throw new ResponseStatusException(UNAUTHORIZED, "Invalid admin credentials");
        }
        String token = "admin-" + UUID.randomUUID();
        validTokens.put(token, Instant.now().plusMillis(tokenTtlMs));
        return token;
    }

    public void ensureAuthorized(String authHeader) {
        String token = extractToken(authHeader);
        Instant expiry = validTokens.get(token);
        if (expiry == null || Instant.now().isAfter(expiry)) {
            validTokens.remove(token);
            throw new ResponseStatusException(UNAUTHORIZED, "Invalid or expired admin token");
        }
    }

    private String extractToken(String authHeader) {
        if (authHeader == null || !authHeader.startsWith("Bearer ")) {
            throw new ResponseStatusException(UNAUTHORIZED, "Admin authorization required");
        }
        return authHeader.substring(7);
    }
}

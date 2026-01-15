package com.gateway.workers;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.Timestamp;
import java.time.Instant;
import java.time.temporal.ChronoUnit;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.gateway.Database;

import redis.clients.jedis.Jedis;

public class WebhookWorker implements Runnable {
    private final Jedis redis;
    private final ObjectMapper mapper = new ObjectMapper();
    private final HttpClient httpClient = HttpClient.newHttpClient();

    public WebhookWorker() {
        this.redis = new Jedis(System.getenv("REDIS_URL"));
    }

    @Override
    public void run() {
        while (true) {
            try {
                java.util.List<String> result = redis.brpop(0, "jobs:webhook");
                if (result != null && result.size() > 1) {
                    processWebhook(result.get(1));
                }
            } catch (Exception e) {
                System.err.println("❌ WebhookWorker Error: " + e.getMessage());
                try { Thread.sleep(2000); } catch (Exception ignored) {}
            }
        }
    }

    private void processWebhook(String json) {
        String logId = null;
        try {
            JsonNode job = mapper.readTree(json);
            logId = job.get("logId").asText();
            
            String merchantId = null;
            String payload = null;
            String url = null;
            String secret = null;
            int attempts = 0;

            // 1. Fetch Log & Merchant Details
            try (Connection conn = Database.getConnection()) {
                String sql = "SELECT w.payload, w.attempts, m.id as merchant_id, m.webhook_url, m.webhook_secret " +
                             "FROM webhook_logs w " +
                             "JOIN merchants m ON w.merchant_id = m.id " +
                             "WHERE w.id = ?::uuid";
                PreparedStatement stmt = conn.prepareStatement(sql);
                stmt.setString(1, logId);
                ResultSet rs = stmt.executeQuery();
                
                if (rs.next()) {
                    payload = rs.getString("payload");
                    attempts = rs.getInt("attempts");
                    merchantId = rs.getString("merchant_id");
                    url = rs.getString("webhook_url");
                    secret = rs.getString("webhook_secret");
                }
            }

            if (url == null || secret == null) {
                System.out.println("⚠️ No Webhook URL/Secret for Log " + logId + ". Skipping.");
                updateStatus(logId, "failed", 0, "No URL configured", null);
                return;
            }

            // 2. Generate HMAC
            String signature = calculateHMAC(payload, secret);

            // 3. Send HTTP Request
            System.out.println("📡 Sending Webhook " + logId + " (Attempt " + (attempts + 1) + ")");
            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(url))
                    .header("Content-Type", "application/json")
                    .header("X-Webhook-Signature", signature)
                    .POST(HttpRequest.BodyPublishers.ofString(payload))
                    .timeout(java.time.Duration.ofSeconds(5))
                    .build();

            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
            
            // 4. Handle Response
            if (response.statusCode() >= 200 && response.statusCode() < 300) {
                updateStatus(logId, "success", response.statusCode(), response.body(), null);
                System.out.println("✅ Webhook Delivered!");
            } else {
                handleFailure(logId, attempts + 1, response.statusCode(), response.body());
            }

        } catch (Exception e) {
            System.err.println("❌ Delivery Failed: " + e.getMessage());
            handleFailure(logId, -1, 0, e.getMessage());
        }
    }

    private void handleFailure(String logId, int newAttempts, int code, String body) {
        if (logId == null) return;
        
        // Calculate Next Retry
        // Test Mode: 0s, 5s, 10s, 15s, 20s
        // Prod Mode: 0s, 1m, 5m, 30m, 2h
        boolean isTest = "true".equals(System.getenv("WEBHOOK_RETRY_INTERVALS_TEST"));
        int[] intervals = isTest ? new int[]{0, 5, 10, 15, 20} : new int[]{0, 60, 300, 1800, 7200};
        
        // If attempts is -1, it means we don't know the current attempts from DB yet, safely assume it's an increment
        // But better to read current attempts. For now, assume newAttempts is passed correctly.
        if (newAttempts == -1) newAttempts = 1;

        if (newAttempts >= 5) {
            updateStatus(logId, "failed", code, body, null);
            System.out.println("❌ Webhook Permanently Failed after 5 attempts");
        } else {
            int delaySeconds = intervals[newAttempts];
            Instant nextRetry = Instant.now().plus(delaySeconds, ChronoUnit.SECONDS);
            updateStatus(logId, "pending", code, body, nextRetry);
            System.out.println("⚠️ Webhook Failed. Retry scheduled in " + delaySeconds + "s");
        }
    }

    private void updateStatus(String logId, String status, int code, String body, Instant nextRetry) {
        try (Connection conn = Database.getConnection()) {
            String sql = "UPDATE webhook_logs SET status=?, attempts=attempts+1, last_attempt_at=NOW(), response_code=?, response_body=?, next_retry_at=? WHERE id=?::uuid";
            PreparedStatement stmt = conn.prepareStatement(sql);
            stmt.setString(1, status);
            stmt.setInt(2, code);
            stmt.setString(3, body);
            stmt.setTimestamp(4, nextRetry != null ? Timestamp.from(nextRetry) : null);
            stmt.setString(5, logId);
            stmt.executeUpdate();
        } catch (Exception e) {
            e.printStackTrace();
        }
    }

    private String calculateHMAC(String data, String key) throws Exception {
        Mac sha256_HMAC = Mac.getInstance("HmacSHA256");
        SecretKeySpec secret_key = new SecretKeySpec(key.getBytes(StandardCharsets.UTF_8), "HmacSHA256");
        sha256_HMAC.init(secret_key);
        byte[] bytes = sha256_HMAC.doFinal(data.getBytes(StandardCharsets.UTF_8));
        StringBuilder hash = new StringBuilder();
        for (byte b : bytes) {
            String hex = Integer.toHexString(0xff & b);
            if (hex.length() == 1) hash.append('0');
            hash.append(hex);
        }
        return hash.toString();
    }
}
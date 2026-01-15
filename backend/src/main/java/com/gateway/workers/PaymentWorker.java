package com.gateway.workers;


import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.Random;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.gateway.Database;

import redis.clients.jedis.Jedis;
public class PaymentWorker implements Runnable {
    private final Jedis redis;
    private final ObjectMapper mapper = new ObjectMapper();

    public PaymentWorker() {
        this.redis = new Jedis(System.getenv("REDIS_URL"));
        System.out.println("✅ Payment Worker Connected to Redis");
    }

    @Override
    public void run() {
        while (true) {
            try {
                // 1. Pop job from Redis List (Blocking wait: 0 means wait forever)
                // Returns [key, value]
                java.util.List<String> result = redis.brpop(0, "jobs:payment");
                if (result != null && result.size() > 1) {
                    String jobJson = result.get(1);
                    processJob(jobJson);
                }
            } catch (Exception e) {
                System.err.println("❌ Worker Error: " + e.getMessage());
                try { Thread.sleep(2000); } catch (Exception ignored) {}
            }
        }
    }

    private void processJob(String json) {
        try {
            JsonNode job = mapper.readTree(json);
            String paymentId = job.get("paymentId").asText();
            String method = job.get("method").asText();

            System.out.println("⚙️ Processing Payment: " + paymentId);

            // 2. Simulate Bank Delay (5-10 seconds)
            // Use environment variable for testing speed
            int delay = "true".equals(System.getenv("TEST_MODE")) 
                ? Integer.parseInt(System.getenv("TEST_PROCESSING_DELAY") != null ? System.getenv("TEST_PROCESSING_DELAY") : "500") 
                : (5000 + new Random().nextInt(5000));
            
            Thread.sleep(delay);

            // 3. Determine Success (Random or Forced)
            boolean isSuccess = "true".equals(System.getenv("TEST_PAYMENT_SUCCESS"));
            if (!"true".equals(System.getenv("TEST_MODE"))) {
                // Production Random Logic
                int chance = new Random().nextInt(100);
                isSuccess = method.equals("upi") ? chance < 90 : chance < 95;
            }

            String status = isSuccess ? "success" : "failed";

            // 4. Update Database
            try (Connection conn = Database.getConnection()) {
                String sql = "UPDATE payments SET status = ?, updated_at = ? WHERE id = ?";
                PreparedStatement stmt = conn.prepareStatement(sql);
                stmt.setString(1, status);
                stmt.setTimestamp(2, Timestamp.from(Instant.now()));
                stmt.setString(3, paymentId);
                stmt.executeUpdate();
            }

            System.out.println("✅ Payment " + paymentId + " marked as " + status);

            // 5. Trigger Webhook (Enqueue for WebhookWorker)
            // For now, we just print. We will implement this in the next step.
            // redis.lpush("jobs:webhook", ...);

        } catch (Exception e) {
            e.printStackTrace();
        }
    }
}
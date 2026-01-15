package com.gateway.workers;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.Random;
import java.util.UUID;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
import com.gateway.Database;

import redis.clients.jedis.Jedis;

public class PaymentWorker implements Runnable {
    private final Jedis redis;
    private final ObjectMapper mapper = new ObjectMapper();

    public PaymentWorker() {
        this.redis = new Jedis(System.getenv("REDIS_URL"));
    }

    @Override
    public void run() {
        while (true) {
            try {
                // Pop from 'jobs:payment'
                java.util.List<String> result = redis.brpop(0, "jobs:payment");
                if (result != null && result.size() > 1) {
                    processJob(result.get(1));
                }
            } catch (Exception e) {
                System.err.println("❌ PaymentWorker Error: " + e.getMessage());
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

            // 1. Simulate Delay
            int delay = "true".equals(System.getenv("TEST_MODE")) 
                ? Integer.parseInt(System.getenv("TEST_PROCESSING_DELAY") != null ? System.getenv("TEST_PROCESSING_DELAY") : "500") 
                : (5000 + new Random().nextInt(5000));
            Thread.sleep(delay);

            // 2. Determine Outcome
            boolean isSuccess = "true".equals(System.getenv("TEST_PAYMENT_SUCCESS"));
            if (!"true".equals(System.getenv("TEST_MODE"))) {
                int chance = new Random().nextInt(100);
                isSuccess = method.equals("upi") ? chance < 90 : chance < 95;
            }
            String status = isSuccess ? "success" : "failed";

            // 3. Update Payment & Fetch Merchant ID
            String merchantId = null;
            int amount = 0;
            
            try (Connection conn = Database.getConnection()) {
                // Update Status
                String updateSql = "UPDATE payments SET status = ?, updated_at = ? WHERE id = ? RETURNING merchant_id, amount";
                PreparedStatement stmt = conn.prepareStatement(updateSql);
                stmt.setString(1, status);
                stmt.setTimestamp(2, Timestamp.from(Instant.now()));
                stmt.setString(3, paymentId);
                ResultSet rs = stmt.executeQuery();
                
                if (rs.next()) {
                    merchantId = rs.getString("merchant_id");
                    amount = rs.getInt("amount");
                }
            }

            if (merchantId != null) {
                System.out.println("✅ Payment " + paymentId + " -> " + status);
                
                // 4. Create Webhook Payload
                ObjectNode payload = mapper.createObjectNode();
                payload.put("event", "payment." + status);
                payload.put("timestamp", Instant.now().getEpochSecond());
                
                ObjectNode data = payload.putObject("data");
                ObjectNode paymentNode = data.putObject("payment");
                paymentNode.put("id", paymentId);
                paymentNode.put("amount", amount);
                paymentNode.put("status", status);

                // 5. Insert into DB (webhook_logs)
                String logId = UUID.randomUUID().toString();
                try (Connection conn = Database.getConnection()) {
                    String logSql = "INSERT INTO webhook_logs (id, merchant_id, event, payload, status, attempts) VALUES (?::uuid, ?::uuid, ?, ?::jsonb, 'pending', 0)";
                    PreparedStatement logStmt = conn.prepareStatement(logSql);
                    logStmt.setString(1, logId);
                    logStmt.setString(2, merchantId);
                    logStmt.setString(3, "payment." + status);
                    logStmt.setString(4, payload.toString());
                    logStmt.executeUpdate();
                }

                // 6. Enqueue Webhook Job
                ObjectNode webhookJob = mapper.createObjectNode();
                webhookJob.put("logId", logId);
                redis.lpush("jobs:webhook", webhookJob.toString());
                System.out.println("FYI: Webhook enqueued for log " + logId);
            }

        } catch (Exception e) {
            e.printStackTrace();
        }
    }
}
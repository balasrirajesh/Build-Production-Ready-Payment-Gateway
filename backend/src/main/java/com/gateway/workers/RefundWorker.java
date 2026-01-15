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

public class RefundWorker implements Runnable {
    private final Jedis redis;
    private final ObjectMapper mapper = new ObjectMapper();

    public RefundWorker() {
        this.redis = new Jedis(System.getenv("REDIS_URL"));
    }

    @Override
    public void run() {
        while (true) {
            try {
                // Pop from 'jobs:refund'
                java.util.List<String> result = redis.brpop(0, "jobs:refund");
                if (result != null && result.size() > 1) {
                    processRefund(result.get(1));
                }
            } catch (Exception e) {
                System.err.println("❌ RefundWorker Error: " + e.getMessage());
                try { Thread.sleep(2000); } catch (Exception ignored) {}
            }
        }
    }

    private void processRefund(String json) {
        try {
            JsonNode job = mapper.readTree(json);
            String refundId = job.get("refundId").asText();
            System.out.println("💸 Processing Refund: " + refundId);

            // 1. Simulate Delay (3-5 seconds)
            int delay = 3000 + new Random().nextInt(2000);
            Thread.sleep(delay);

            String merchantId = null;
            int amount = 0;

            // 2. Update Database
            try (Connection conn = Database.getConnection()) {
                String sql = "UPDATE refunds SET status = 'processed', processed_at = ? WHERE id = ? RETURNING merchant_id, amount";
                PreparedStatement stmt = conn.prepareStatement(sql);
                stmt.setTimestamp(1, Timestamp.from(Instant.now()));
                stmt.setString(2, refundId);
                ResultSet rs = stmt.executeQuery();

                if (rs.next()) {
                    merchantId = rs.getString("merchant_id");
                    amount = rs.getInt("amount");
                }
            }

            if (merchantId != null) {
                System.out.println("✅ Refund " + refundId + " Processed");

                // 3. Create Webhook Payload
                ObjectNode payload = mapper.createObjectNode();
                payload.put("event", "refund.processed");
                payload.put("timestamp", Instant.now().getEpochSecond());

                ObjectNode data = payload.putObject("data");
                ObjectNode refundNode = data.putObject("refund");
                refundNode.put("id", refundId);
                refundNode.put("amount", amount);
                refundNode.put("status", "processed");

                // 4. Log Webhook
                String logId = UUID.randomUUID().toString();
                try (Connection conn = Database.getConnection()) {
                    String logSql = "INSERT INTO webhook_logs (id, merchant_id, event, payload, status, attempts) VALUES (?::uuid, ?::uuid, ?, ?::jsonb, 'pending', 0)";
                    PreparedStatement logStmt = conn.prepareStatement(logSql);
                    logStmt.setString(1, logId);
                    logStmt.setString(2, merchantId);
                    logStmt.setString(3, "refund.processed");
                    logStmt.setString(4, payload.toString());
                    logStmt.executeUpdate();
                }

                // 5. Enqueue Webhook Job
                ObjectNode webhookJob = mapper.createObjectNode();
                webhookJob.put("logId", logId);
                redis.lpush("jobs:webhook", webhookJob.toString());
            }

        } catch (Exception e) {
            e.printStackTrace();
        }
    }
}
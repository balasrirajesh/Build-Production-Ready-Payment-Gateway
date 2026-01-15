package com.gateway;

import java.sql.Connection;
import java.sql.PreparedStatement; // Import
import java.sql.ResultSet;

import com.gateway.workers.PaymentWorker;
import com.gateway.workers.RefundWorker;
import com.gateway.workers.WebhookWorker;

import redis.clients.jedis.Jedis;

public class WorkerMain {
    public static void main(String[] args) {
        System.out.println("🚀 Java Worker Service Starting...");

        // 1. Start Payment Worker
        new Thread(new PaymentWorker()).start();
        
        // 2. Start Webhook Worker
        new Thread(new WebhookWorker()).start();

        // 3. Start Refund Worker (NEW)
        new Thread(new RefundWorker()).start();

        System.out.println("✅ All Worker Threads Started");

        // 4. Start Retry Scheduler
        new Thread(() -> {
            Jedis redis = new Jedis(System.getenv("REDIS_URL"));
            while(true) {
                try {
                    Thread.sleep(5000); 
                    try (Connection conn = Database.getConnection()) {
                        String sql = "SELECT id FROM webhook_logs WHERE status = 'pending' AND next_retry_at <= NOW()";
                        PreparedStatement stmt = conn.prepareStatement(sql);
                        ResultSet rs = stmt.executeQuery();
                        
                        while(rs.next()) {
                            String logId = rs.getString("id");
                            System.out.println("🔄 Retrying Webhook: " + logId);
                            String json = "{\"logId\":\"" + logId + "\"}";
                            redis.lpush("jobs:webhook", json);
                        }
                    }
                } catch (Exception e) {
                    System.err.println("Scheduler Error: " + e.getMessage());
                }
            }
        }).start();

        // Keep alive
        try { Thread.sleep(Long.MAX_VALUE); } catch (InterruptedException e) {}
    }
}
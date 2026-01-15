// backend/src/main/java/com/gateway/WorkerMain.java
package com.gateway;

import com.gateway.workers.PaymentWorker;

public class WorkerMain {
    public static void main(String[] args) {
        System.out.println("🚀 Java Worker Service Starting...");

        // Start Payment Worker in a separate thread
        Thread paymentThread = new Thread(new PaymentWorker());
        paymentThread.start();
        
        System.out.println("✅ Payment Worker Thread Started");

        // Keep main thread alive
        try {
            paymentThread.join();
        } catch (InterruptedException e) {
            e.printStackTrace();
        }
    }
}
# 💳 Payment Gateway Simulation

A **full-stack fintech system** that simulates how a **real-world Payment Gateway / Payment Aggregator** works internally.

Unlike simple CRUD projects, this application focuses on **real payment architecture concepts** such as **asynchronous processing**, **background workers**, **secure webhooks**, and **refund lifecycles** — the same patterns used by platforms like **Stripe**, **Razorpay**, and **PayPal**.

This repository is written to be **easy to understand for any developer**, even if they are new to fintech systems.

---

## 🧭 What Problem This Project Solves

In real payment systems:

* Payments are **never processed synchronously**
* APIs must respond fast, even when banks take time
* Merchants must be **notified automatically** when payments complete
* Refunds must be **validated, tracked, and auditable**

Most student projects ignore these realities.

**This project solves that gap** by simulating a production-style payment gateway with proper system design.

---

## 🏗️ High-Level Architecture

The system is split into **independent services**, each responsible for one clear job.

### 🧠 Core Idea

> **APIs should be fast. Heavy work should happen in the background.**

This is achieved using **Redis queues + background workers**.

---


## Structure of Project


payment-gateway/
│
├── backend/ # Core backend & worker logic
│ ├── src/
│ │ ├── config/
│ │ │ └── db.ts # PostgreSQL connection & pooling
│ │ │
│ │ ├── controllers/ # Business logic layer
│ │ │ ├── order.controller.ts
│ │ │ ├── payment.controller.ts
│ │ │ ├── refund.controller.ts
│ │ │ └── webhook.controller.ts
│ │ │
│ │ ├── middleware/
│ │ │ └── auth.ts # X-API-Key / X-API-Secret validation
│ │ │
│ │ ├── routes/ # HTTP route definitions
│ │ │ ├── order.routes.ts
│ │ │ ├── payment.routes.ts
│ │ │ ├── refund.routes.ts
│ │ │ └── webhook.routes.ts
│ │ │
│ │ ├── workers/
│ │ │ └── payment.worker.ts # Redis job consumer (async processing)
│ │ │
│ │ ├── utils/
│ │ │ └── validation.ts # Luhn algorithm, regex validation
│ │ │
│ │ ├── scripts/
│ │ │ └── seed.ts # Seed merchant & test data
│ │ │
│ │ └── index.ts # Application entry point
│ │
│ ├── Dockerfile # Backend container definition
│ └── package.json
│
├── dashboard/ # Merchant Dashboard (Frontend)
│ ├── src/
│ │ ├── pages/
│ │ │ ├── Login.jsx # Merchant authentication UI
│ │ │ ├── Dashboard.jsx # Metrics & order creation
│ │ │ └── Transactions.jsx # Payments & refunds view
│ │ └── main.jsx
│ ├── Dockerfile
│ └── package.json
│
├── checkout-page/ # Hosted Checkout (Customer-facing)
│ ├── src/
│ │ └── App.jsx # Payment UI & status polling
│ ├── Dockerfile
│ └── package.json
│
├── postgres/
│ └── schema.sql # Complete DB schema
│
├── docker-compose.yml # Service orchestration
└── README.md # Documentation

## 🧩 Services Explained (One by One)

### 1️⃣ Backend API Service

This is the **entry point** for all requests.

Responsibilities:

* Authenticate merchants using `X-API-Key` and `X-API-Secret`
* Create orders and store them in the database
* Accept payment requests from the checkout page
* Push payment and refund jobs into Redis
* Expose read-only endpoints for UI polling

❗ Important:

* The API **never waits** for payment completion
* It responds immediately after pushing a job

---

### 2️⃣ Redis (Message Queue)

Redis acts as a **job buffer** between the API and the worker.

Why Redis?

* Extremely fast
* Prevents API blocking
* Handles sudden traffic spikes

In this system:

* Each payment or refund becomes a **job**
* Jobs are processed **one by one** by the worker

---

### 3️⃣ Background Worker Service

This service runs in a **separate container**.

Responsibilities:

* Listen to Redis continuously
* Simulate bank processing delay
* Validate payment or refund state
* Update transaction records
* Trigger webhooks after final state

This mimics **real bank settlement systems**.

---

### 4️⃣ PostgreSQL Database

PostgreSQL stores the **source of truth**.

Stored entities:

* Merchants
* Orders
* Payments
* Refunds
* Webhook delivery logs

Design decisions:

* All IDs use `TEXT` (e.g., `m_123`, `order_test_01`)
* Enables flexibility and avoids FK mismatches

---

### 5️⃣ Merchant Dashboard (Frontend)

Used by merchants to:

* Create payment orders
* Track transactions
* Monitor refunds
* Debug webhook deliveries

The dashboard **never handles secrets directly**.

---

### 6️⃣ Hosted Checkout Page (Frontend)

Public-facing payment page.

Responsibilities:

* Displays order summary
* Accepts UPI or Card input
* Performs client-side validation
* Polls payment status until completion

No merchant secrets are exposed here.

---

## 🔄 Complete Payment Flow (Detailed)

### Step 1: Merchant Creates Order

* Merchant submits amount and currency
* Backend creates `order_id`
* Order saved with status `created`

### Step 2: Customer Initiates Payment

* Customer opens checkout using `order_id`
* Payment details submitted

### Step 3: Job Queuing

* API pushes payment job into Redis
* API responds immediately

### Step 4: Worker Processing

* Worker picks the job
* Simulates bank delay
* Marks payment `success` or `failed`

### Step 5: Database Update

* Final state saved in PostgreSQL

### Step 6: Webhook Delivery

* Webhook payload generated
* Signed using `HMAC-SHA256`
* Sent to merchant endpoint
* Delivery result logged

---

## 🔁 Refund Flow (Detailed)

* Merchant requests refund
* System validates payment status
* Refund job queued
* Worker processes refund
* Refund state updated
* Webhook notification sent

---

## 🔐 Security Design

Implemented security concepts:

* API authentication using headers
* No secret keys exposed to frontend
* Webhook signature verification
* Limited public endpoints

---

## 🌟 Engineering Highlights

### Asynchronous Architecture

* Prevents API blocking
* Improves reliability

### Event-Driven Webhooks

* Enables merchant automation
* Decouples systems

### Refund State Management

* Prevents double refunds
* Ensures data consistency

---

## 💻 Tech Stack

### Backend & Worker

* Node.js
* TypeScript
* Express.js
* Redis
* pg (node-postgres)

### Database

* PostgreSQL v15

### Frontend

* React.js (Vite)
* Tailwind CSS

### DevOps

* Docker
* Docker Compose

---

## ⚙️ Local Setup

```bash
docker-compose down -v
docker-compose up --build
```

---

## 🏁 Final Notes

This project is intentionally **architecture-heavy** and **logic-focused**.

It demonstrates:

* How real payment gateways are structured
* Why async systems matter
* How distributed services communicate

Perfect for **learning**, **interviews**, and **system design discussions**.

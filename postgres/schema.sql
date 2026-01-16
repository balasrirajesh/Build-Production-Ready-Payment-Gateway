CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS merchants (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    api_key TEXT UNIQUE NOT NULL,
    api_secret TEXT NOT NULL,
    webhook_url TEXT,
    webhook_secret TEXT DEFAULT 'whsec_' || lower(encode(gen_random_bytes(16), 'hex')),
    created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS orders (
    id TEXT PRIMARY KEY,
    merchant_id TEXT REFERENCES merchants(id),
    amount INTEGER NOT NULL CHECK (amount >= 100),
    currency TEXT DEFAULT 'INR',
    receipt TEXT,
    notes JSONB,
    status TEXT DEFAULT 'created',
    created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS payments (
    id TEXT PRIMARY KEY,
    order_id TEXT REFERENCES orders(id),
    merchant_id TEXT REFERENCES merchants(id),
    amount INTEGER NOT NULL,
    currency TEXT DEFAULT 'INR',
    method TEXT,
    status TEXT DEFAULT 'pending',
    vpa TEXT,
    card_network TEXT,
    card_last4 TEXT,
    captured BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);
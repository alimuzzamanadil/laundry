-- 020_distance_based_delivery_pricing.sql

CREATE TABLE IF NOT EXISTS platform_settings (
    key VARCHAR(80) PRIMARY KEY,
    value JSONB NOT NULL,
    updated_by UUID REFERENCES users(id) ON DELETE SET NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO platform_settings (key, value)
VALUES ('delivery_pricing', '{"per_km_rate": 1.50, "base_fee": 0.00, "min_fee": 1.00}'::jsonb)
ON CONFLICT (key) DO NOTHING;

ALTER TABLE orders
ADD COLUMN IF NOT EXISTS distance_km NUMERIC(8, 2),
ADD COLUMN IF NOT EXISTS delivery_fee NUMERIC(10, 2) NOT NULL DEFAULT 0.00;

-- 008_shop_approval_workflow.sql
ALTER TABLE shops
ADD COLUMN IF NOT EXISTS status VARCHAR(20) NOT NULL DEFAULT 'PENDING'
CHECK (status IN ('PENDING', 'APPROVED', 'REJECTED'));

ALTER TABLE shops
ADD COLUMN IF NOT EXISTS rejection_reason TEXT;

-- Mark existing seeded shops as APPROVED
UPDATE shops SET status = 'APPROVED' WHERE is_active = TRUE;

-- Allow SHOP_OWNER role in users table
ALTER TABLE users DROP CONSTRAINT IF EXISTS users_role_check;
ALTER TABLE users
ADD CONSTRAINT users_role_check CHECK (role IN ('CUSTOMER', 'STAFF', 'ADMIN', 'SHOP_OWNER'));

CREATE INDEX IF NOT EXISTS idx_shops_status ON shops(status);

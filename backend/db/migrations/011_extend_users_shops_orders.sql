-- 011_extend_users_shops_orders.sql

-- Extend users with branch assignment, active flag, and BRANCH_MANAGER role
ALTER TABLE users
ADD COLUMN IF NOT EXISTS branch_id UUID REFERENCES branches(id) ON DELETE SET NULL,
ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT TRUE;

ALTER TABLE users DROP CONSTRAINT IF EXISTS users_role_check;
ALTER TABLE users
ADD CONSTRAINT users_role_check CHECK (role IN ('CUSTOMER', 'STAFF', 'BRANCH_MANAGER', 'SHOP_OWNER', 'ADMIN'));

CREATE INDEX IF NOT EXISTS idx_users_branch_role ON users(branch_id, role);

-- Extend shops with coordinates for map display and collection routing
ALTER TABLE shops
ADD COLUMN IF NOT EXISTS latitude NUMERIC(10, 7),
ADD COLUMN IF NOT EXISTS longitude NUMERIC(10, 7);

-- Extend orders with branch assignment, coordinates, and multi-branch lifecycle statuses
ALTER TABLE orders
ADD COLUMN IF NOT EXISTS branch_id UUID REFERENCES branches(id) ON DELETE RESTRICT,
ADD COLUMN IF NOT EXISTS pickup_lat NUMERIC(10, 7),
ADD COLUMN IF NOT EXISTS pickup_lng NUMERIC(10, 7),
ADD COLUMN IF NOT EXISTS delivery_lat NUMERIC(10, 7),
ADD COLUMN IF NOT EXISTS delivery_lng NUMERIC(10, 7),
ADD COLUMN IF NOT EXISTS pickup_address_id UUID REFERENCES customer_addresses(id) ON DELETE SET NULL;

ALTER TABLE orders DROP CONSTRAINT IF EXISTS orders_status_check;
ALTER TABLE orders
ADD CONSTRAINT orders_status_check CHECK (status IN (
    'PLACED',
    'PENDING_BRANCH_ASSIGNMENT',
    'PENDING_PICKUP',
    'PICKUP_ASSIGNED',
    'PICKED_UP',
    'RECEIVED_AT_BRANCH',
    'SENT_TO_SHOP',
    'SHOP_ACCEPTED',
    'IN_PROCESS',
    'WASHING',
    'IRONING',
    'PROCESSING',
    'READY_FOR_COLLECTION',
    'COLLECTION_ASSIGNED',
    'COLLECTED_FROM_SHOP',
    'RECEIVED_AT_BRANCH_AFTER_SERVICE',
    'READY_FOR_DELIVERY',
    'DELIVERY_ASSIGNED',
    'OUT_FOR_DELIVERY',
    'DELIVERED',
    'CANCELLED'
));

CREATE INDEX IF NOT EXISTS idx_orders_branch_status ON orders(branch_id, status);
CREATE INDEX IF NOT EXISTS idx_orders_shop_status ON orders(shop_id, status);

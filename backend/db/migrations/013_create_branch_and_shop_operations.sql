-- 013_create_branch_and_shop_operations.sql
CREATE TABLE IF NOT EXISTS branch_receipts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    branch_id UUID NOT NULL REFERENCES branches(id) ON DELETE RESTRICT,
    order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    receipt_type VARCHAR(30) NOT NULL CHECK (receipt_type IN ('FROM_CUSTOMER_PICKUP', 'FROM_SHOP_COLLECTION')),
    assignment_id UUID REFERENCES logistics_assignments(id) ON DELETE SET NULL,
    verified_by UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    notes TEXT,
    verified_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_branch_receipts_branch_order ON branch_receipts(branch_id, order_id);

CREATE TABLE IF NOT EXISTS shop_handovers (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    branch_id UUID NOT NULL REFERENCES branches(id) ON DELETE RESTRICT,
    shop_id UUID NOT NULL REFERENCES shops(id) ON DELETE RESTRICT,
    order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    handed_over_by UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    staff_id UUID REFERENCES users(id) ON DELETE SET NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'SENT' CHECK (status IN ('SENT', 'ACCEPTED', 'REJECTED')),
    rejection_reason TEXT,
    handed_over_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    responded_at TIMESTAMP WITH TIME ZONE
);

CREATE INDEX IF NOT EXISTS idx_shop_handovers_shop_status ON shop_handovers(shop_id, status);
CREATE INDEX IF NOT EXISTS idx_shop_handovers_branch_order ON shop_handovers(branch_id, order_id);

-- 012_create_logistics_assignments.sql
CREATE TABLE IF NOT EXISTS logistics_assignments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    branch_id UUID NOT NULL REFERENCES branches(id) ON DELETE RESTRICT,
    staff_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    assigned_by UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    assignment_type VARCHAR(30) NOT NULL CHECK (assignment_type IN ('CUSTOMER_PICKUP', 'SHOP_COLLECTION', 'CUSTOMER_DELIVERY')),
    status VARCHAR(20) NOT NULL DEFAULT 'ASSIGNED' CHECK (status IN ('ASSIGNED', 'IN_PROGRESS', 'COMPLETED', 'PARTIAL', 'CANCELLED')),
    notes TEXT,
    assigned_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    completed_at TIMESTAMP WITH TIME ZONE
);

CREATE INDEX IF NOT EXISTS idx_logistics_branch_type ON logistics_assignments(branch_id, assignment_type);
CREATE INDEX IF NOT EXISTS idx_logistics_staff_status ON logistics_assignments(staff_id, status);

CREATE TABLE IF NOT EXISTS logistics_assignment_items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    assignment_id UUID NOT NULL REFERENCES logistics_assignments(id) ON DELETE CASCADE,
    order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    shop_id UUID REFERENCES shops(id) ON DELETE SET NULL,
    status VARCHAR(25) NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'COLLECTED', 'DELIVERED', 'FAILED', 'RETURNED_TO_BRANCH')),
    failure_reason TEXT,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (assignment_id, order_id)
);

CREATE INDEX IF NOT EXISTS idx_logistics_items_assignment ON logistics_assignment_items(assignment_id);
CREATE INDEX IF NOT EXISTS idx_logistics_items_order ON logistics_assignment_items(order_id);

-- 021_create_damage_reports.sql
CREATE TABLE IF NOT EXISTS damage_reports (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    order_id UUID NOT NULL UNIQUE REFERENCES orders(id) ON DELETE CASCADE,
    branch_id UUID NOT NULL REFERENCES branches(id) ON DELETE RESTRICT,
    customer_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    shop_id UUID REFERENCES shops(id) ON DELETE SET NULL,
    contact_phone VARCHAR(30) NOT NULL,
    contact_email VARCHAR(150) NOT NULL,
    severity VARCHAR(20) NOT NULL DEFAULT 'MINOR' CHECK (severity IN ('MINOR', 'MODERATE', 'SEVERE')),
    description TEXT NOT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'OPEN' CHECK (status IN (
        'OPEN',
        'MANAGER_RESPONDED',
        'CUSTOMER_VERIFIED',
        'DISPUTED'
    )),
    manager_feedback TEXT,
    refund_amount NUMERIC(10, 2) NOT NULL DEFAULT 0.00 CHECK (refund_amount >= 0),
    refund_status VARCHAR(20) NOT NULL DEFAULT 'NONE' CHECK (refund_status IN ('NONE', 'APPROVED', 'PAID')),
    responded_by UUID REFERENCES users(id) ON DELETE SET NULL,
    responded_at TIMESTAMP WITH TIME ZONE,
    customer_verification_notes TEXT,
    verified_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_damage_reports_branch_status ON damage_reports(branch_id, status);
CREATE INDEX IF NOT EXISTS idx_damage_reports_customer ON damage_reports(customer_id);

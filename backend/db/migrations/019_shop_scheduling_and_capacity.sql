-- 019_shop_scheduling_and_capacity.sql

ALTER TABLE shops
ADD COLUMN IF NOT EXISTS accepting_orders BOOLEAN NOT NULL DEFAULT TRUE,
ADD COLUMN IF NOT EXISTS pause_until TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS vacation_start DATE,
ADD COLUMN IF NOT EXISTS vacation_end DATE,
ADD COLUMN IF NOT EXISTS max_daily_orders INTEGER NOT NULL DEFAULT 25 CHECK (max_daily_orders >= 1),
ADD COLUMN IF NOT EXISTS max_daily_weight_kg NUMERIC(10, 2) NOT NULL DEFAULT 200.00 CHECK (max_daily_weight_kg >= 0),
ADD COLUMN IF NOT EXISTS max_active_orders INTEGER NOT NULL DEFAULT 50 CHECK (max_active_orders >= 1),
ADD COLUMN IF NOT EXISTS timezone VARCHAR(60) NOT NULL DEFAULT 'Asia/Dhaka';

ALTER TABLE shop_services
ADD COLUMN IF NOT EXISTS min_quantity NUMERIC(8, 2) NOT NULL DEFAULT 1.00 CHECK (min_quantity > 0),
ADD COLUMN IF NOT EXISTS processing_hours INTEGER NOT NULL DEFAULT 24 CHECK (processing_hours >= 1),
ADD COLUMN IF NOT EXISTS daily_capacity INTEGER CHECK (daily_capacity IS NULL OR daily_capacity >= 1),
ADD COLUMN IF NOT EXISTS is_temporarily_unavailable BOOLEAN NOT NULL DEFAULT FALSE;

ALTER TABLE orders
ADD COLUMN IF NOT EXISTS shop_notes TEXT,
ADD COLUMN IF NOT EXISTS issue_reported TEXT;

CREATE TABLE IF NOT EXISTS shop_weekly_hours (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    shop_id UUID NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
    day_of_week INTEGER NOT NULL CHECK (day_of_week >= 0 AND day_of_week <= 6),
    shift_index INTEGER NOT NULL DEFAULT 1 CHECK (shift_index >= 1),
    is_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    open_time TIME NOT NULL DEFAULT '08:00:00',
    close_time TIME NOT NULL DEFAULT '21:00:00',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (shop_id, day_of_week, shift_index)
);

CREATE INDEX IF NOT EXISTS idx_shop_weekly_hours_shop ON shop_weekly_hours(shop_id, day_of_week);

CREATE TABLE IF NOT EXISTS shop_availability_exceptions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    shop_id UUID NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    exception_type VARCHAR(30) NOT NULL CHECK (exception_type IN (
        'CLOSED',
        'NO_NEW_ORDERS',
        'NO_PROCESSING',
        'CUSTOM_HOURS',
        'REDUCED_CAPACITY'
    )),
    custom_open_time TIME,
    custom_close_time TIME,
    reduced_max_orders INTEGER CHECK (reduced_max_orders IS NULL OR reduced_max_orders >= 0),
    reason TEXT,
    conflict_acknowledged BOOLEAN NOT NULL DEFAULT FALSE,
    affected_order_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CHECK (end_date >= start_date)
);

CREATE INDEX IF NOT EXISTS idx_shop_exceptions_shop_dates ON shop_availability_exceptions(shop_id, start_date, end_date);

CREATE TABLE IF NOT EXISTS shop_schedule_audit_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    shop_id UUID NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
    actor_id UUID REFERENCES users(id) ON DELETE SET NULL,
    action VARCHAR(80) NOT NULL,
    details JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_shop_schedule_audit_shop ON shop_schedule_audit_logs(shop_id, created_at DESC);

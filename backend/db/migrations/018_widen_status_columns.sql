-- 018_widen_status_columns.sql
ALTER TABLE orders ALTER COLUMN status TYPE VARCHAR(50);
ALTER TABLE order_status_history ALTER COLUMN status TYPE VARCHAR(50);

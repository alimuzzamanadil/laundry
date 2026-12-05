-- 016_add_branch_id_to_shops.sql
ALTER TABLE shops
ADD COLUMN IF NOT EXISTS branch_id UUID REFERENCES branches(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_shops_branch ON shops(branch_id);

-- Backfill existing seeded shops to the default seeded branch if present
UPDATE shops
SET branch_id = 'd0000000-0000-0000-0000-000000000001'
WHERE branch_id IS NULL
  AND EXISTS (SELECT 1 FROM branches WHERE id = 'd0000000-0000-0000-0000-000000000001');

-- 003_seed_branches.sql
-- Seed default Branch Manager (same bcrypt hash as 001_seed_data.sql for demo parity)
INSERT INTO users (id, name, email, password_hash, phone, role)
VALUES (
  'a0000000-0000-0000-0000-000000000004',
  'Downtown Branch Manager',
  'manager@laundry.com',
  '$2a$10$wT5a0sT6R/7a6v7zZ7b/Q.12tF7kH3q3tY4nE5pI6eR.G6yG3oV6.',
  '+1-800-555-0104',
  'BRANCH_MANAGER'
)
ON CONFLICT (email) DO NOTHING;

-- Seed default Central/Downtown Branch with a GeoJSON Polygon
INSERT INTO branches (id, name, address, phone, email, manager_id, latitude, longitude, service_polygon, status)
VALUES (
  'd0000000-0000-0000-0000-000000000001',
  'Downtown Central Branch',
  '100 Main Logistics Hub, Downtown',
  '+1-800-555-0200',
  'downtown@laundry.com',
  'a0000000-0000-0000-0000-000000000004',
  23.8103000,
  90.4125000,
  '{
    "type": "Polygon",
    "coordinates": [[
      [90.3800, 23.7800],
      [90.4450, 23.7800],
      [90.4450, 23.8450],
      [90.3800, 23.8450],
      [90.3800, 23.7800]
    ]]
  }'::jsonb,
  'ACTIVE'
)
ON CONFLICT (id) DO NOTHING;

-- Link seeded branch manager and existing unassigned STAFF to the default branch
UPDATE users
SET branch_id = 'd0000000-0000-0000-0000-000000000001'
WHERE id = 'a0000000-0000-0000-0000-000000000004'
   OR (role = 'STAFF' AND branch_id IS NULL);

-- Backfill existing orders without a branch_id to the default branch
UPDATE orders
SET branch_id = 'd0000000-0000-0000-0000-000000000001'
WHERE branch_id IS NULL;

-- Backfill sample coordinates on seeded shops if missing
UPDATE shops SET latitude = 23.8110, longitude = 90.4120 WHERE id = 'c0000000-0000-0000-0000-000000000001' AND latitude IS NULL;
UPDATE shops SET latitude = 23.8180, longitude = 90.4210 WHERE id = 'c0000000-0000-0000-0000-000000000002' AND latitude IS NULL;
UPDATE shops SET latitude = 23.8040, longitude = 90.4050 WHERE id = 'c0000000-0000-0000-0000-000000000003' AND latitude IS NULL;

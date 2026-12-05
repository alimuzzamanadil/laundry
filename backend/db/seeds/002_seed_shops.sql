-- 002_seed_shops.sql
INSERT INTO shops (id, owner_id, name, tagline, description, location, area, phone, hours, turnaround, delivery_fee, badge, rating, review_count)
VALUES
  (
    'c0000000-0000-0000-0000-000000000001',
    'a0000000-0000-0000-0000-000000000001',
    'FreshFold Express Laundry',
    'Same-day wash, fold & eco-friendly steam care',
    'Modern high-efficiency machines with hypoallergenic detergents, individual garment tagging, and express doorstep pickup.',
    '420 Market Street, Downtown',
    'Downtown',
    '+1 (555) 234-8910',
    '8:00 AM - 10:00 PM',
    '24 hrs',
    2.00,
    'Top Rated',
    4.9,
    214
  ),
  (
    'c0000000-0000-0000-0000-000000000002',
    'a0000000-0000-0000-0000-000000000001',
    'Sparkle & Press Dry Cleaners',
    'Couture dry cleaning & crisp suit tailoring care',
    'Specialized hydrocarbon and gentle wet-cleaning for silk dresses, 2-piece suits, wool coats, and formal wear.',
    '88 Oakridge Avenue, Midtown',
    'Midtown',
    '+1 (555) 391-4420',
    '7:30 AM - 9:00 PM',
    '36 hrs',
    2.50,
    'Dry Clean Specialist',
    4.8,
    168
  ),
  (
    'c0000000-0000-0000-0000-000000000003',
    'a0000000-0000-0000-0000-000000000001',
    'BubbleHub Neighborhood Wash',
    'Affordable everyday laundry & bulky bedding care',
    'Family-run laundry hub equipped with oversized commercial washers for comforters, blankets, and weekly household loads.',
    '152 Westside Blvd, West End',
    'West End',
    '+1 (555) 782-1190',
    '8:00 AM - 11:00 PM',
    '24 hrs',
    1.50,
    'Best Value',
    4.7,
    129
  ),
  (
    'c0000000-0000-0000-0000-000000000004',
    'a0000000-0000-0000-0000-000000000001',
    'Velvet Garment Care Atelier',
    'Premium stain removal, dry cleaning & delicate care',
    'Hand-finished garment care with multi-stage spot treatment, breathable garment bags, and free pickup & delivery.',
    '19 Parkview Plaza, Uptown',
    'Uptown',
    '+1 (555) 604-7733',
    '9:00 AM - 8:30 PM',
    '48 hrs',
    0.00,
    'Premium Care',
    4.9,
    95
  )
ON CONFLICT (id) DO NOTHING;

INSERT INTO shop_services (shop_id, service_id, price, turnaround)
VALUES
  ('c0000000-0000-0000-0000-000000000001', 'b0000000-0000-0000-0000-000000000001', 2.50, '24 hrs'),
  ('c0000000-0000-0000-0000-000000000001', 'b0000000-0000-0000-0000-000000000002', 3.75, '24 hrs'),
  ('c0000000-0000-0000-0000-000000000001', 'b0000000-0000-0000-0000-000000000005', 1.25, '12 hrs'),
  ('c0000000-0000-0000-0000-000000000001', 'b0000000-0000-0000-0000-000000000006', 18.00, '48 hrs'),

  ('c0000000-0000-0000-0000-000000000002', 'b0000000-0000-0000-0000-000000000003', 14.00, '36 hrs'),
  ('c0000000-0000-0000-0000-000000000002', 'b0000000-0000-0000-0000-000000000004', 16.50, '36 hrs'),
  ('c0000000-0000-0000-0000-000000000002', 'b0000000-0000-0000-0000-000000000002', 4.00, '24 hrs'),
  ('c0000000-0000-0000-0000-000000000002', 'b0000000-0000-0000-0000-000000000005', 1.50, '12 hrs'),

  ('c0000000-0000-0000-0000-000000000003', 'b0000000-0000-0000-0000-000000000001', 2.25, '24 hrs'),
  ('c0000000-0000-0000-0000-000000000003', 'b0000000-0000-0000-0000-000000000002', 3.50, '24 hrs'),
  ('c0000000-0000-0000-0000-000000000003', 'b0000000-0000-0000-0000-000000000006', 16.50, '48 hrs'),
  ('c0000000-0000-0000-0000-000000000003', 'b0000000-0000-0000-0000-000000000005', 1.10, '24 hrs'),

  ('c0000000-0000-0000-0000-000000000004', 'b0000000-0000-0000-0000-000000000003', 15.50, '48 hrs'),
  ('c0000000-0000-0000-0000-000000000004', 'b0000000-0000-0000-0000-000000000004', 18.00, '48 hrs'),
  ('c0000000-0000-0000-0000-000000000004', 'b0000000-0000-0000-0000-000000000006', 19.50, '48 hrs'),
  ('c0000000-0000-0000-0000-000000000004', 'b0000000-0000-0000-0000-000000000005', 1.40, '24 hrs'),
  ('c0000000-0000-0000-0000-000000000004', 'b0000000-0000-0000-0000-000000000001', 2.80, '24 hrs')
ON CONFLICT (shop_id, service_id) DO NOTHING;

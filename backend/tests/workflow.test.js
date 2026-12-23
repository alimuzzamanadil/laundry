import test from 'node:test';
import assert from 'node:assert/strict';
import { ORDER_STATUS, ORDER_STATUS_TRANSITIONS } from '../src/shared/constants/orderStatus.js';
import { createOrderSchema } from '../src/modules/orders/orders.validation.js';
import { createBranchSchema } from '../src/modules/branches/branches.validation.js';
import { createPickupAssignmentSchema } from '../src/modules/pickup/pickup.validation.js';
import { completeCustomerDeliverySchema } from '../src/modules/delivery/delivery.validation.js';
import { verifyHandoverSchema } from '../src/modules/payments/payments.validation.js';
import { shopsService } from '../src/modules/shops/shops.service.js';
import {
  createDamageReportSchema,
  respondDamageReportSchema,
  verifyDamageReportSchema,
} from '../src/modules/damageReports/damageReports.validation.js';

test('Workflow: order lifecycle has valid forward transitions and terminal states', () => {
  assert.deepEqual(ORDER_STATUS_TRANSITIONS[ORDER_STATUS.DELIVERED], []);
  assert.deepEqual(ORDER_STATUS_TRANSITIONS[ORDER_STATUS.CANCELLED], []);
  assert.ok(ORDER_STATUS_TRANSITIONS[ORDER_STATUS.PENDING_PICKUP].includes(ORDER_STATUS.PICKUP_ASSIGNED));
  assert.ok(ORDER_STATUS_TRANSITIONS[ORDER_STATUS.SENT_TO_SHOP].includes(ORDER_STATUS.SHOP_ACCEPTED));
  assert.ok(ORDER_STATUS_TRANSITIONS[ORDER_STATUS.READY_FOR_COLLECTION].includes(ORDER_STATUS.COLLECTION_ASSIGNED));
  assert.ok(ORDER_STATUS_TRANSITIONS[ORDER_STATUS.OUT_FOR_DELIVERY].includes(ORDER_STATUS.DELIVERED));
});

test('Orders validation: rejects order without shop_id or pickup coordinates', () => {
  const missingShop = createOrderSchema.safeParse({
    pickup_address: '123 Main St',
    delivery_address: '123 Main St',
    pickup_lat: 23.81,
    pickup_lng: 90.41,
    pickup_date: '2026-12-06T10:00',
    items: [{ service_id: 'b0000000-0000-0000-0000-000000000001', quantity: 2 }],
  });
  assert.equal(missingShop.success, false);

  const missingCoords = createOrderSchema.safeParse({
    shop_id: 'c0000000-0000-0000-0000-000000000001',
    pickup_address: '123 Main St',
    delivery_address: '123 Main St',
    pickup_date: '2026-12-06T10:00',
    items: [{ service_id: 'b0000000-0000-0000-0000-000000000001', quantity: 2 }],
  });
  assert.equal(missingCoords.success, false);
});

test('Orders validation: accepts valid single-shop order with pickup coordinates', () => {
  const valid = createOrderSchema.safeParse({
    shop_id: 'c0000000-0000-0000-0000-000000000001',
    pickup_address: '123 Main St',
    delivery_address: '123 Main St',
    pickup_lat: 23.81,
    pickup_lng: 90.41,
    pickup_date: '2026-12-06T10:00',
    items: [{ service_id: 'b0000000-0000-0000-0000-000000000001', quantity: 2 }],
  });
  assert.equal(valid.success, true);
});

test('Logistics & Cash validation: bulk pickup, cash collection, and handover verification', () => {
  assert.equal(
    createPickupAssignmentSchema.safeParse({
      staff_id: 'a0000000-0000-0000-0000-000000000002',
      order_ids: ['e0000000-0000-0000-0000-000000000001', 'e0000000-0000-0000-0000-000000000002'],
    }).success,
    true
  );

  assert.equal(completeCustomerDeliverySchema.safeParse({ collected_amount: -5 }).success, false);
  assert.equal(completeCustomerDeliverySchema.safeParse({ collected_amount: 25.5 }).success, true);

  assert.equal(verifyHandoverSchema.safeParse({ status: 'VERIFIED' }).success, true);
  assert.equal(verifyHandoverSchema.safeParse({ status: 'INVALID' }).success, false);
});

test('Branches validation: requires valid GeoJSON Polygon', () => {
  const validBranch = createBranchSchema.safeParse({
    name: 'North Branch',
    address: '45 North Ave',
    phone: '+1-555-0199',
    latitude: 23.85,
    longitude: 90.42,
    service_polygon: {
      type: 'Polygon',
      coordinates: [[
        [90.40, 23.84],
        [90.44, 23.84],
        [90.44, 23.87],
        [90.40, 23.87],
        [90.40, 23.84],
      ]],
    },
  });
  assert.equal(validBranch.success, true);
});

test('Shops turnaround: parses hours and days into minimum turnaround days', () => {
  assert.equal(shopsService._parseTurnaroundDays('24 hrs'), 1);
  assert.equal(shopsService._parseTurnaroundDays('36 hrs'), 2);
  assert.equal(shopsService._parseTurnaroundDays('48 hrs'), 2);
  assert.equal(shopsService._parseTurnaroundDays('3 days'), 3);
});

test('Damage reports validation: customer report, manager refund response, and verification', () => {
  assert.equal(
    createDamageReportSchema.safeParse({
      order_id: 'e0000000-0000-0000-0000-000000000001',
      contact_phone: '+8801700000000',
      contact_email: 'cust@example.com',
      severity: 'SEVERE',
      description: 'White shirt has a torn sleeve after ironing.',
    }).success,
    true
  );

  assert.equal(
    respondDamageReportSchema.safeParse({
      manager_feedback: 'Verified tear; issuing full refund for shirt.',
      refund_amount: 15,
      refund_status: 'PAID',
    }).success,
    true
  );

  assert.equal(
    verifyDamageReportSchema.safeParse({
      verified: true,
      customer_verification_notes: 'Refund received, thank you.',
    }).success,
    true
  );
});

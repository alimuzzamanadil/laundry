import test from 'node:test';
import assert from 'node:assert/strict';
import {
  validateGeoJsonPolygon,
  isPointInPolygon,
  doPolygonsOverlap,
  calculateDistanceKm,
} from '../src/shared/utils/geoUtils.js';

const boxA = {
  type: 'Polygon',
  coordinates: [[
    [90.38, 23.78],
    [90.44, 23.78],
    [90.44, 23.84],
    [90.38, 23.84],
    [90.38, 23.78],
  ]],
};

const boxBNonOverlapping = {
  type: 'Polygon',
  coordinates: [[
    [90.46, 23.78],
    [90.52, 23.78],
    [90.52, 23.84],
    [90.46, 23.84],
    [90.46, 23.78],
  ]],
};

const boxCOverlapping = {
  type: 'Polygon',
  coordinates: [[
    [90.42, 23.80],
    [90.48, 23.80],
    [90.48, 23.86],
    [90.42, 23.86],
    [90.42, 23.80],
  ]],
};

test('Geo: validateGeoJsonPolygon accepts valid closed polygon', () => {
  assert.equal(validateGeoJsonPolygon(boxA).valid, true);
});

test('Geo: validateGeoJsonPolygon rejects unclosed polygon', () => {
  const unclosed = {
    type: 'Polygon',
    coordinates: [[
      [90.38, 23.78],
      [90.44, 23.78],
      [90.44, 23.84],
      [90.38, 23.84],
    ]],
  };
  assert.equal(validateGeoJsonPolygon(unclosed).valid, false);
});

test('Geo: isPointInPolygon routes interior point and rejects exterior point', () => {
  assert.equal(isPointInPolygon(23.81, 90.41, boxA), true);
  assert.equal(isPointInPolygon(23.90, 90.50, boxA), false);
});

test('Geo: doPolygonsOverlap detects overlap and non-overlap accurately', () => {
  assert.equal(doPolygonsOverlap(boxA, boxCOverlapping), true);
  assert.equal(doPolygonsOverlap(boxA, boxBNonOverlapping), false);
});

test('Geo: calculateDistanceKm computes 0 for same point and accurate Haversine distance', () => {
  assert.equal(calculateDistanceKm(23.8103, 90.4125, 23.8103, 90.4125), 0);
  const dist = calculateDistanceKm(23.8103, 90.4125, 23.8603, 90.4125);
  assert.ok(dist > 5 && dist < 6, `Expected ~5.56 km, got ${dist}`);
});

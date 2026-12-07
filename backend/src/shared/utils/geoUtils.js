/**
 * Geospatial utilities for GeoJSON Polygon validation, point-in-polygon routing,
 * and polygon overlap detection without requiring PostGIS.
 */

export function validateGeoJsonPolygon(polygon) {
  if (!polygon || polygon.type !== 'Polygon' || !Array.isArray(polygon.coordinates)) {
    return { valid: false, error: 'Service area must be a valid GeoJSON Polygon.' };
  }
  const ring = polygon.coordinates[0];
  if (!Array.isArray(ring) || ring.length < 4) {
    return { valid: false, error: 'Polygon must have at least 3 distinct vertices (4 coordinates including closure).' };
  }

  for (const pt of ring) {
    if (!Array.isArray(pt) || pt.length < 2) {
      return { valid: false, error: 'Each polygon coordinate must be [longitude, latitude].' };
    }
    const [lng, lat] = pt;
    if (typeof lng !== 'number' || typeof lat !== 'number' || Number.isNaN(lng) || Number.isNaN(lat)) {
      return { valid: false, error: 'Polygon coordinates must be valid numbers.' };
    }
    if (lng < -180 || lng > 180 || lat < -90 || lat > 90) {
      return { valid: false, error: 'Polygon coordinates out of valid geographic bounds.' };
    }
  }

  const first = ring[0];
  const last = ring[ring.length - 1];
  if (first[0] !== last[0] || first[1] !== last[1]) {
    return { valid: false, error: 'Polygon outer ring must be closed (first and last coordinate must match).' };
  }

  // Check for self-intersection among non-adjacent edges
  const n = ring.length - 1;
  for (let i = 0; i < n; i++) {
    for (let j = i + 2; j < n; j++) {
      if (i === 0 && j === n - 1) continue; // adjacent at closure
      if (segmentsIntersect(ring[i], ring[i + 1], ring[j], ring[j + 1])) {
        return { valid: false, error: 'Polygon edges cannot self-intersect.' };
      }
    }
  }

  return { valid: true };
}

/**
 * Ray-casting point-in-polygon check.
 * @param {number} lat
 * @param {number} lng
 * @param {object} polygon GeoJSON Polygon ({ type: 'Polygon', coordinates: [[[lng, lat], ...]] })
 */
export function isPointInPolygon(lat, lng, polygon) {
  if (!polygon || !Array.isArray(polygon.coordinates) || !polygon.coordinates[0]) {
    return false;
  }
  const ring = polygon.coordinates[0];
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i][0];
    const yi = ring[i][1];
    const xj = ring[j][0];
    const yj = ring[j][1];

    const intersect =
      yi > lat !== yj > lat &&
      lng < ((xj - xi) * (lat - yi)) / (yj - yi || 1e-12) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function orientation(p, q, r) {
  const val = (q[1] - p[1]) * (r[0] - q[0]) - (q[0] - p[0]) * (r[1] - q[1]);
  if (Math.abs(val) < 1e-12) return 0;
  return val > 0 ? 1 : 2;
}

function onSegment(p, q, r) {
  return (
    q[0] <= Math.max(p[0], r[0]) &&
    q[0] >= Math.min(p[0], r[0]) &&
    q[1] <= Math.max(p[1], r[1]) &&
    q[1] >= Math.min(p[1], r[1])
  );
}

function segmentsIntersect(p1, q1, p2, q2) {
  const o1 = orientation(p1, q1, p2);
  const o2 = orientation(p1, q1, q2);
  const o3 = orientation(p2, q2, p1);
  const o4 = orientation(p2, q2, q1);

  if (o1 !== o2 && o3 !== o4) return true;
  if (o1 === 0 && onSegment(p1, p2, q1)) return true;
  if (o2 === 0 && onSegment(p1, q2, q1)) return true;
  if (o3 === 0 && onSegment(p2, p1, q2)) return true;
  if (o4 === 0 && onSegment(p2, q1, q2)) return true;
  return false;
}

export function doPolygonsOverlap(polyA, polyB) {
  const ringA = polyA?.coordinates?.[0];
  const ringB = polyB?.coordinates?.[0];
  if (!ringA || !ringB) return false;

  // 1. Any vertex of A inside B or vice versa
  for (let i = 0; i < ringA.length - 1; i++) {
    if (isPointInPolygon(ringA[i][1], ringA[i][0], polyB)) return true;
  }
  for (let j = 0; j < ringB.length - 1; j++) {
    if (isPointInPolygon(ringB[j][1], ringB[j][0], polyA)) return true;
  }

  // 2. Any edge of A intersects any edge of B
  for (let i = 0; i < ringA.length - 1; i++) {
    for (let j = 0; j < ringB.length - 1; j++) {
      if (segmentsIntersect(ringA[i], ringA[i + 1], ringB[j], ringB[j + 1])) {
        return true;
      }
    }
  }
  return false;
}

/**
 * Haversine great-circle distance in kilometers, rounded to 2 decimals.
 */
export function calculateDistanceKm(lat1, lng1, lat2, lng2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(Number(lat2) - Number(lat1));
  const dLng = toRad(Number(lng2) - Number(lng1));
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(Number(lat1))) *
      Math.cos(toRad(Number(lat2))) *
      Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Number((R * c).toFixed(2));
}

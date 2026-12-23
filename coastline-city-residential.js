import { CITY_ROAD_PURPOSES, CITY_ROAD_COORDINATES } from './coastline-city-road-network.js';

export const CITY_RESIDENTIAL_SITES = Object.freeze([
  { id: 'bayview-cottage', name: 'Bayview Cottage', x: -180, z: -180, width: 36, depth: 32, height: 10, yardMargin: 8, drivewayWidth: 8.5, colorIndex: 0 },
  { id: 'seabreeze-home', name: 'Seabreeze Home', x: 180, z: -60, width: 34, depth: 30, height: 9, yardMargin: 8, drivewayWidth: 8.5, colorIndex: 3 },
].map(site => Object.freeze(site)));

export const CITY_PRESERVED_PARKING_LOTS = Object.freeze([
  Object.freeze({ x: -60, z: -60, width: 30, depth: 18 }),
  Object.freeze({ x: 60, z: 60, width: 30, depth: 18 }),
]);

const existingBuildingFootprints = Object.freeze([
  { x: -180, z: 60, width: 59, depth: 52 },
  { x: 180, z: 60, width: 59, depth: 52 },
  { x: -180, z: -60, width: 59, depth: 52 },
  { x: -60, z: -180, width: 52, depth: 49 },
  { x: 60, z: -180, width: 56, depth: 49 },
  { x: 180, z: -180, width: 55, depth: 50 },
  { x: 180, z: 180, width: 66, depth: 60 },
  { x: -180, z: 180, width: 59, depth: 52 },
  { x: 60, z: 180, width: 56, depth: 52 },
  { x: -60, z: 180, width: 59, depth: 55 },
  { x: -60, z: 60, width: 79, depth: 72 },
  { x: 60, z: -60, width: 72, depth: 72 },
]);

const roadNorthOf = z => CITY_ROAD_COORDINATES.find(coordinate => coordinate > z);
const roadWidthAt = coordinate => Math.max( ...CITY_ROAD_PURPOSES
  .filter(route => route.coordinate === coordinate)
  .map(route => route.width), 8);

export const CITY_YARD_GATES = Object.freeze(CITY_RESIDENTIAL_SITES.map(site => {
  const roadZ = roadNorthOf(site.z);
  return Object.freeze({
    siteId: site.id,
    x: site.x,
    z: site.z + site.depth / 2 + site.yardMargin,
    width: site.drivewayWidth,
    roadZ,
    pathEndZ: roadZ - roadWidthAt(roadZ) / 2 - 2.5,
  });
}));

export const CITY_YARD_FENCE_SEGMENTS = Object.freeze(CITY_RESIDENTIAL_SITES.flatMap(site => {
  const halfWidth = site.width / 2 + site.yardMargin;
  const halfDepth = site.depth / 2 + site.yardMargin;
  const frontZ = site.z + halfDepth;
  const sideDepth = halfDepth * 2;
  const frontSegmentWidth = (halfWidth * 2 - site.drivewayWidth) / 2;
  const frontOffset = site.drivewayWidth / 2 + frontSegmentWidth / 2;
  const segments = [
    { id: site.id + '-rear', siteId: site.id, kind: 'rail', x: site.x, z: site.z - halfDepth, width: halfWidth * 2, depth: 0.22, height: 1.12 },
    { id: site.id + '-west', siteId: site.id, kind: 'rail', x: site.x - halfWidth, z: site.z, width: 0.22, depth: sideDepth, height: 1.12 },
    { id: site.id + '-east', siteId: site.id, kind: 'rail', x: site.x + halfWidth, z: site.z, width: 0.22, depth: sideDepth, height: 1.12 },
    { id: site.id + '-front-west', siteId: site.id, kind: 'rail', x: site.x - frontOffset, z: frontZ, width: frontSegmentWidth, depth: 0.22, height: 1.12 },
    { id: site.id + '-front-east', siteId: site.id, kind: 'rail', x: site.x + frontOffset, z: frontZ, width: frontSegmentWidth, depth: 0.22, height: 1.12 },
    { id: site.id + '-gate-west-post', siteId: site.id, kind: 'post', x: site.x - site.drivewayWidth / 2, z: frontZ, width: 0.34, depth: 0.34, height: 1.12 },
    { id: site.id + '-gate-east-post', siteId: site.id, kind: 'post', x: site.x + site.drivewayWidth / 2, z: frontZ, width: 0.34, depth: 0.34, height: 1.12 },
  ];
  return segments.map(segment => Object.freeze(segment));
}));

export const CITY_YARD_PATHS = Object.freeze(CITY_RESIDENTIAL_SITES.map(site => {
  const gate = CITY_YARD_GATES.find(item => item.siteId === site.id);
  return Object.freeze({
    id: site.id + '-front-walk',
    siteId: site.id,
    x: site.x,
    startZ: site.z + site.depth / 2,
    gateZ: gate.z,
    endZ: gate.pathEndZ,
    width: 3.4,
  });
}));

export const CITY_YARD_GARDENS = Object.freeze(CITY_RESIDENTIAL_SITES.flatMap(site => {
  const offset = site.width / 2 + site.yardMargin / 2;
  return [
    Object.freeze({ id: site.id + '-west-flowerbed', siteId: site.id, x: site.x - offset, z: site.z - 1, width: 3.6, depth: 12, height: 0.41, style: 'flowers' }),
    Object.freeze({ id: site.id + '-east-flowerbed', siteId: site.id, x: site.x + offset, z: site.z - 1, width: 3.6, depth: 12, height: 0.41, style: 'flowers' }),
  ];
}));

export function isCityFenceBlocked(x, z, radius = 0, segments = CITY_YARD_FENCE_SEGMENTS) {
  if (![x, z, radius].every(Number.isFinite) || radius < 0) return true;
  return segments.some(segment => {
    const dx = x - segment.x;
    const dz = z - segment.z;
    const c = Math.cos(-(segment.rotation || 0));
    const s = Math.sin(-(segment.rotation || 0));
    const localX = dx * c - dz * s;
    const localZ = dx * s + dz * c;
    return Math.abs(localX) <= segment.width / 2 + radius &&
      Math.abs(localZ) <= segment.depth / 2 + radius;
  });
}

export function isCityResidentialObstacleBlocked(x, z, radius = 0, jumpHeight = 0) {
  if (isCityFenceBlocked(x, z, radius)) return true;
  return CITY_YARD_GARDENS.some(bed =>
    jumpHeight <= bed.height + 0.05 &&
    Math.abs(x - bed.x) <= bed.width / 2 + radius &&
    Math.abs(z - bed.z) <= bed.depth / 2 + radius
  );
}

function overlaps(a, b, padding = 0) {
  return Math.abs(a.x - b.x) < (a.width + b.width) / 2 + padding &&
    Math.abs(a.z - b.z) < (a.depth + b.depth) / 2 + padding;
}

export function validateCityResidentialLayout() {
  const errors = [];
  const ids = new Set();
  for (const site of CITY_RESIDENTIAL_SITES) {
    if (ids.has(site.id)) errors.push('Duplicate residential site id: ' + site.id);
    ids.add(site.id);
    if (![site.x, site.z, site.width, site.depth, site.height, site.yardMargin, site.drivewayWidth].every(Number.isFinite)) {
      errors.push('Residential site has non-finite dimensions: ' + site.id);
      continue;
    }
    if (site.width <= 0 || site.depth <= 0 || site.height <= 0 || site.yardMargin <= 0 || site.drivewayWidth <= 4) {
      errors.push('Residential site has invalid dimensions: ' + site.id);
    }
    if (existingBuildingFootprints.some(building => overlaps(site, building, 1))) {
      errors.push('Residential house overlaps an existing city building: ' + site.id);
    }
    if (CITY_PRESERVED_PARKING_LOTS.some(lot => overlaps(site, lot, 1))) {
      errors.push('Residential house overlaps an existing parking lot: ' + site.id);
    }
    for (const route of CITY_ROAD_PURPOSES) {
      const road = route.axis === 'north-south'
        ? { x: route.coordinate, z: (route.start + route.end) / 2, width: route.width, depth: route.end - route.start }
        : { x: (route.start + route.end) / 2, z: route.coordinate, width: route.end - route.start, depth: route.width };
      if (overlaps(site, road, 2)) errors.push('Residential house overlaps a city road: ' + site.id + ' / ' + route.id);
    }
    const gate = CITY_YARD_GATES.find(item => item.siteId === site.id);
    const path = CITY_YARD_PATHS.find(item => item.siteId === site.id);
    if (!gate || !path || gate.width < 7 || gate.pathEndZ <= gate.z) {
      errors.push('Residential yard has no usable street access: ' + site.id);
      continue;
    }
    for (let z = path.startZ; z <= path.endZ; z += 1) {
      if (isCityResidentialObstacleBlocked(path.x, z, path.width / 2 - 0.25)) {
        errors.push('Residential path is blocked by a fence: ' + site.id);
        break;
      }
    }
  }
  for (const segment of CITY_YARD_FENCE_SEGMENTS) {
    if (CITY_ROAD_PURPOSES.some(route => {
      const road = route.axis === 'north-south'
        ? { x: route.coordinate, z: (route.start + route.end) / 2, width: route.width, depth: route.end - route.start }
        : { x: (route.start + route.end) / 2, z: route.coordinate, width: route.end - route.start, depth: route.width };
      return overlaps(segment, road, 0.5);
    })) errors.push('Yard fence overlaps a city street: ' + segment.id);
  }
  return errors;
}

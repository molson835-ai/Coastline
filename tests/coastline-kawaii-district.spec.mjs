import test from 'node:test';
import assert from 'node:assert/strict';
import { KAWAII_COASTAL_PALETTE, KAWAII_COASTAL_STYLE_VERSION, createKawaiiCoastalDistrict, validateKawaiiCoastalDistrict } from '../coastline-kawaii-district.js';

test('kawaii coastal style contract is stable and immutable', () => {
  assert.equal(KAWAII_COASTAL_STYLE_VERSION, 'coastline-kawaii-coastal-v1');
  assert.equal(KAWAII_COASTAL_PALETTE.seaGlass, '#73cbd0');
  assert.equal(Object.isFrozen(KAWAII_COASTAL_PALETTE), true);
});
test('compact district has a connected walk-first route network', () => {
  const district = createKawaiiCoastalDistrict();
  assert.equal(district.bounds.width, 180);
  assert.equal(district.bounds.depth, 160);
  assert.equal(district.routes.nodes.length, 9);
  assert.equal(district.routes.edges.length, 8);
  assert.deepEqual(validateKawaiiCoastalDistrict(district), []);
});
test('district transform consistently moves and scales all authored content', () => {
  const district = createKawaiiCoastalDistrict({ originX: 100, originZ: -40, scale: 2 });
  assert.deepEqual(district.origin, { x: 100, z: -40 });
  assert.deepEqual(district.bounds, { minX: -80, maxX: 280, minZ: -200, maxZ: 120, width: 360, depth: 320 });
  const harbor = district.routes.nodes.find(node => node.id === 'harbor-gate');
  assert.deepEqual({ x: harbor.x, z: harbor.z }, { x: 100, z: -180 });
  const cafe = district.buildings.find(building => building.id === 'pearl-cafe');
  assert.deepEqual({ x: cafe.x, z: cafe.z, width: cafe.width, depth: cafe.depth }, { x: 50, z: -128, width: 26, depth: 20 });
  assert.deepEqual(validateKawaiiCoastalDistrict(district), []);
});
test('district factory rejects invalid transforms', () => {
  assert.throws(() => createKawaiiCoastalDistrict({ scale: 0 }), /scale must be positive/);
  assert.throws(() => createKawaiiCoastalDistrict({ originX: Infinity }), /origin must be finite/);
});
test('validator rejects disconnected routes, overlapping buildings and out-of-bounds discoveries', () => {
  const source = createKawaiiCoastalDistrict();
  const broken = { ...source, routes: { ...source.routes, edges: source.routes.edges.slice(0, 2) }, buildings: [...source.buildings, { ...source.buildings[0], id: 'overlap', x: source.buildings[0].x + 1 }], discoveries: [...source.discoveries, { id: 'outside', x: 1000, z: 1000 }] };
  const errors = validateKawaiiCoastalDistrict(broken);
  assert.ok(errors.some(error => /connected network/.test(error)));
  assert.ok(errors.some(error => /overlap/.test(error)));
  assert.ok(errors.some(error => /outside/.test(error)));
});

test('live building style selection is deterministic and uses the shared kawaii palette', async () => {
  const { chooseKawaiiBuildingStyle } = await import('../coastline-kawaii-district.js');
  const first = chooseKawaiiBuildingStyle('Pearl Cafe', 4);
  assert.deepEqual(first, chooseKawaiiBuildingStyle('Pearl Cafe', 4));
  assert.equal(first.styleVersion, KAWAII_COASTAL_STYLE_VERSION);
  assert.equal(typeof first.facade, 'number');
  assert.equal(typeof first.roof, 'number');
  assert.equal(typeof first.accent, 'number');
  assert.equal(Object.isFrozen(first), true);
  assert.equal(chooseKawaiiBuildingStyle('Tiny Lighthouse', 4).landmark, true);
});

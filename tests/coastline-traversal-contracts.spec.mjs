import test from 'node:test';
import assert from 'node:assert/strict';
import {
  COASTLINE_BRIDGE_SPANS,
  getCoastlineBridgeSpanAt,
  isCoastlineBridgeWalkable,
  clampCoastlineBridgePosition,
} from '../coastline-traversal-contracts.js';

test('bridge traversal contracts describe every visible transition span', () => {
  assert.deepEqual(COASTLINE_BRIDGE_SPANS.map(span => span.id), [
    'city-island', 'island-waterfront', 'waterfront-port',
  ]);
  assert.ok(COASTLINE_BRIDGE_SPANS.every(span => span.width === 5.2));
});

test('bridge spans return stable longitudinal and lateral coordinates', () => {
  const city = getCoastlineBridgeSpanAt('city', 0, -760);
  assert.equal(city?.id, 'city-island');
  assert.equal(city.t, 0.5);
  assert.equal(city.lateral, 0);
  assert.equal(getCoastlineBridgeSpanAt('city', 2.5, -760)?.id, 'city-island');
  assert.equal(getCoastlineBridgeSpanAt('city', 2.7, -760), null);
  assert.equal(getCoastlineBridgeSpanAt('city', 0, -710)?.t, 0);
  assert.equal(getCoastlineBridgeSpanAt('city', 0, -709), null);

  const island = getCoastlineBridgeSpanAt('island', 500, 340);
  assert.equal(island?.id, 'city-island');
  assert.equal(island.t, 0.5);

  const east = getCoastlineBridgeSpanAt('waterfront', 660, 500);
  assert.equal(east?.id, 'island-waterfront');
  assert.equal(east.t, 0.5);

  const west = getCoastlineBridgeSpanAt('port', 340, 500);
  assert.equal(west?.id, 'waterfront-port');
  assert.equal(west.t, 0.5);
});

test('walking and vehicle clearance share the visible bridge deck envelope', () => {
  assert.equal(isCoastlineBridgeWalkable('city', 0, -760), true);
  assert.equal(isCoastlineBridgeWalkable('city', 2.4, -760), true);
  assert.equal(isCoastlineBridgeWalkable('city', 2.6, -760), false);
  assert.equal(isCoastlineBridgeWalkable('city', 0, -709), false);
  assert.equal(isCoastlineBridgeWalkable('city', 0, -760, { radius: 0.5 }), true);
  assert.equal(isCoastlineBridgeWalkable('city', 2.4, -760, { radius: 0.5 }), false);
  assert.equal(isCoastlineBridgeWalkable('waterfront', 660, 500), true);
  assert.equal(isCoastlineBridgeWalkable('waterfront', 660, 503), false);
  assert.equal(isCoastlineBridgeWalkable('waterfront', 660, 500, { mode: 'on-foot' }), true);
  assert.equal(isCoastlineBridgeWalkable('waterfront', 660, 500, { mode: 'swimming' }), false);
});


test('bridge position clamping follows each authored span and preserves its longitudinal coordinate', () => {
  assert.deepEqual(clampCoastlineBridgePosition('city', 9, -760, 0), { x: 2.48, z: -760 });
  assert.deepEqual(clampCoastlineBridgePosition('island', 490, 340, 0), { x: 497.52, z: 340 });
  assert.deepEqual(clampCoastlineBridgePosition('waterfront', 660, 510, 0), { x: 660, z: 502.48 });
  assert.deepEqual(clampCoastlineBridgePosition('port', 340, 490, 0), { x: 340, z: 497.52 });
  assert.deepEqual(clampCoastlineBridgePosition('city', 20, -760, 0), { x: 20, z: -760 });
  assert.deepEqual(clampCoastlineBridgePosition('city', 9, -760, 0.5), { x: 1.98, z: -760 });
});

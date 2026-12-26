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
  assert.ok(COASTLINE_BRIDGE_SPANS.every(span => span.width === 9.5));
});

test('bridge spans return stable longitudinal and lateral coordinates', () => {
  const city = getCoastlineBridgeSpanAt('city', 0, -800);
  assert.equal(city?.id, 'city-island');
  assert.equal(city.t, 0.5);
  assert.equal(city.lateral, 0);
  assert.equal(getCoastlineBridgeSpanAt('city', 4.6, -800)?.id, 'city-island');
  assert.equal(getCoastlineBridgeSpanAt('city', 4.8, -800), null);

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
  assert.equal(isCoastlineBridgeWalkable('city', 0, -800), true);
  assert.equal(isCoastlineBridgeWalkable('city', 4.1, -800), true);
  assert.equal(isCoastlineBridgeWalkable('city', 4.7, -800), false);
  assert.equal(isCoastlineBridgeWalkable('city', 0, -749), false);
  assert.equal(isCoastlineBridgeWalkable('city', 0, -800, { radius: 0.5 }), true);
  assert.equal(isCoastlineBridgeWalkable('city', 4.2, -800, { radius: 0.5 }), false);
  assert.equal(isCoastlineBridgeWalkable('waterfront', 660, 500), true);
  assert.equal(isCoastlineBridgeWalkable('waterfront', 660, 503), true);
  assert.equal(isCoastlineBridgeWalkable('waterfront', 660, 504.7), false);
  assert.equal(isCoastlineBridgeWalkable('waterfront', 660, 500, { mode: 'on-foot' }), true);
  assert.equal(isCoastlineBridgeWalkable('waterfront', 660, 500, { mode: 'swimming' }), false);
});


test('bridge position clamping follows each authored span and preserves its longitudinal coordinate', () => {
  assert.deepEqual(clampCoastlineBridgePosition('city', 9, -800, 0), { x: 4.63, z: -800 });
  assert.deepEqual(clampCoastlineBridgePosition('island', 490, 340, 0), { x: 495.37, z: 340 });
  assert.deepEqual(clampCoastlineBridgePosition('waterfront', 660, 510, 0), { x: 660, z: 504.63 });
  assert.deepEqual(clampCoastlineBridgePosition('port', 340, 490, 0), { x: 340, z: 495.37 });
  assert.deepEqual(clampCoastlineBridgePosition('city', 20, -800, 0), { x: 20, z: -800 });
  assert.deepEqual(clampCoastlineBridgePosition('city', 9, -800, 0.5), { x: 4.13, z: -800 });
});

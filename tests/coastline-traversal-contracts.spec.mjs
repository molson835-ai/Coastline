import test from 'node:test';
import assert from 'node:assert/strict';
import {
  COASTLINE_BRIDGE_SPANS,
  getCoastlineBridgeSpanAt,
  isCoastlineBridgeWalkable,
} from '../coastline-traversal-contracts.js';

test('bridge traversal contracts describe every visible transition span', () => {
  assert.deepEqual(COASTLINE_BRIDGE_SPANS.map(span => span.id), [
    'city-island', 'island-waterfront', 'waterfront-port',
  ]);
  assert.ok(COASTLINE_BRIDGE_SPANS.every(span => span.width === 5.2));
});

test('bridge spans return stable longitudinal and lateral coordinates', () => {
  const city = getCoastlineBridgeSpanAt('city', 0, -800);
  assert.equal(city?.id, 'city-island');
  assert.equal(city.t, 0.5);
  assert.equal(city.lateral, 0);
  assert.equal(getCoastlineBridgeSpanAt('city', 2.5, -800)?.id, 'city-island');
  assert.equal(getCoastlineBridgeSpanAt('city', 2.7, -800), null);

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
  assert.equal(isCoastlineBridgeWalkable('city', 2.4, -800), true);
  assert.equal(isCoastlineBridgeWalkable('city', 2.6, -800), false);
  assert.equal(isCoastlineBridgeWalkable('city', 0, -749), false);
  assert.equal(isCoastlineBridgeWalkable('city', 0, -800, { radius: 0.5 }), true);
  assert.equal(isCoastlineBridgeWalkable('city', 2.4, -800, { radius: 0.5 }), false);
  assert.equal(isCoastlineBridgeWalkable('waterfront', 660, 500), true);
  assert.equal(isCoastlineBridgeWalkable('waterfront', 660, 503), false);
  assert.equal(isCoastlineBridgeWalkable('waterfront', 660, 500, { mode: 'on-foot' }), true);
  assert.equal(isCoastlineBridgeWalkable('waterfront', 660, 500, { mode: 'swimming' }), false);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CREEKSIDE_ACCESS_ROUTE,
  CREEKSIDE_OVERLOOK,
  distanceToCreeksideOverlook,
  canRevealCreeksideOverlook,
} from '../creekside-overlook.js';

test('the hidden access route is a bounded, continuous walkable trail from its marker to the overlook', () => {
  assert.ok(CREEKSIDE_ACCESS_ROUTE.points.length >= 4);
  assert.deepEqual(CREEKSIDE_ACCESS_ROUTE.points[0], { x: -350, z: 640 });
  assert.deepEqual(CREEKSIDE_ACCESS_ROUTE.points.at(-1), CREEKSIDE_OVERLOOK.position);
  for (const point of CREEKSIDE_ACCESS_ROUTE.points) {
    assert.ok(Math.abs(point.x) < 710 && Math.abs(point.z) < 710);
  }
  assert.ok(CREEKSIDE_ACCESS_ROUTE.width >= 2 && CREEKSIDE_ACCESS_ROUTE.width <= 3.5);
});

test('overlook can only be revealed after all three Creekside stages', () => {
  assert.equal(canRevealCreeksideOverlook([]), false);
  assert.equal(canRevealCreeksideOverlook(['distant-glimmer', 'radio-fragment']), false);
  assert.equal(canRevealCreeksideOverlook(['distant-glimmer', 'old-access-road']), false);
  assert.equal(canRevealCreeksideOverlook(['distant-glimmer', 'radio-fragment', 'old-access-road']), true);
});

test('overlook proximity helper is bounded and rejects invalid positions', () => {
  const { x, z } = CREEKSIDE_OVERLOOK.position;
  assert.equal(distanceToCreeksideOverlook(x, z), 0);
  assert.ok(distanceToCreeksideOverlook(x + 3, z) <= 3);
  assert.equal(distanceToCreeksideOverlook(NaN, z), Infinity);
  assert.equal(distanceToCreeksideOverlook(x, z, NaN), Infinity);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CITY_REFERENCE_LANDMARKS,
  validateCityReferenceLandmarks,
} from '../coastline-city-reference-landmarks.js';

test('reference landmarks include the lighthouse, fountain plaza, heart garden, and waterfall cave', () => {
  const ids = CITY_REFERENCE_LANDMARKS.map(item => item.id);
  for (const id of ['lighthouse', 'fountain-plaza', 'heart-flower-garden', 'waterfall-cave']) {
    assert.ok(ids.includes(id), 'missing reference landmark: ' + id);
  }
});

test('reference landmark footprints stay clear of roads and functional building footprints', () => {
  assert.deepEqual(validateCityReferenceLandmarks(), []);
});

test('the bridge landing remains an unobstructed approach to the central avenue', () => {
  const landing = CITY_REFERENCE_LANDMARKS.find(item => item.id === 'bridge-landing-clearance');
  assert.ok(landing);
  assert.equal(landing.axis, 'north-south');
  assert.equal(landing.centerX, 0);
  assert.equal(landing.startZ, -750);
  assert.equal(landing.endZ, -240);
  assert.ok(landing.clearanceWidth >= 9);
});

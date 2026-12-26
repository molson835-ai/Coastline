Failed to create stream fd: Operation not permitted
Failed to create stream fd: Operation not permitted
Failed to create stream fd: Operation not permitted
import { readFileSync } from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CITY_REFERENCE_LANDMARKS,
  CITY_EXPLORATION_LOOP,
  validateCityReferenceLandmarks,
  CITY_REFERENCE_SOLID_COLLIDERS,
  CITY_REFERENCE_BRIDGE_CLEARANCE,
} from '../coastline-city-reference-landmarks.js';

test('reference landmarks include the lighthouse, fountain plaza, tidal garden, and waterfall cave', () => {
  const ids = CITY_REFERENCE_LANDMARKS.map(item => item.id);
  for (const id of ['lighthouse', 'fountain-plaza', 'tidal-garden', 'waterfall-cave']) {
    assert.ok(ids.includes(id), 'missing reference landmark: ' + id);
  }
});

test('the creek and cove walking loop stays inside the compact island and reaches the cave', () => {
  assert.equal(CITY_EXPLORATION_LOOP.id, 'creek-cove-loop');
  assert.ok(CITY_EXPLORATION_LOOP.points.length >= 8);
  assert.deepEqual(CITY_EXPLORATION_LOOP.destinations, [
    'waterfall-cave', 'monocacy-creek', 'coastline-headlands', 'waterfall-cave',
  ]);
  assert.deepEqual(validateCityReferenceLandmarks(), []);
});

test('reference landmark footprints stay clear of roads and functional building footprints', () => {
  assert.deepEqual(validateCityReferenceLandmarks(), []);
});

test('the bridge landing remains an unobstructed approach to the central avenue', () => {
  const landing = CITY_REFERENCE_BRIDGE_CLEARANCE;
  assert.ok(landing);
  assert.equal(landing.axis, 'north-south');
  assert.equal(landing.centerX, 0);
  assert.equal(landing.startZ, -750);
  assert.equal(landing.endZ, -240);
  assert.ok(landing.clearanceWidth >= 9);
});

test('solid landmark colliders do not cover the bridge approach or the cave access lane', () => {
  assert.ok(CITY_REFERENCE_SOLID_COLLIDERS.some(item => item.id === 'fountain-basin'));
  assert.ok(CITY_REFERENCE_SOLID_COLLIDERS.some(item => item.id === 'lighthouse-base'));
  assert.ok(CITY_REFERENCE_SOLID_COLLIDERS.some(item => item.id === 'waterfall-rock-west'));
  assert.ok(CITY_REFERENCE_SOLID_COLLIDERS.some(item => item.id === 'waterfall-rock-east'));
  assert.deepEqual(validateCityReferenceLandmarks(), []);
});

test('live game loads the landmark module and applies its solid colliders', () => {
  const game = readFileSync(new URL('../game-v3.html', import.meta.url), 'utf8');
  assert.match(game, /from '\.\/coastline-city-reference-landmarks\.js'/);
  assert.match(game, /createCityReferenceLandmarks\(\{THREE,scene,groundY\}\)/);
  assert.equal((game.match(/CITY_REFERENCE_SOLID_COLLIDERS\.some/g) || []).length, 2, 'landmark solid footprints block player and pedestrian movement');
  assert.match(game, /referenceCityLandmarks:\(\)=>/);
});

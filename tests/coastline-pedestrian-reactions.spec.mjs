import test from 'node:test';
import assert from 'node:assert/strict';
import { choosePedestrianEvasion, createPedestrianImpactReaction, chooseResidentDestination } from '../coastline-pedestrian-reactions.js';

test('pedestrians only evade when a fast closing vehicle is within reaction range', () => {
  assert.equal(choosePedestrianEvasion({ id: 1, distance: 10, vehicleSpeed: 22 }), null);
  assert.equal(choosePedestrianEvasion({ id: 1, distance: 5, vehicleSpeed: 8 }), null);
  assert.equal(choosePedestrianEvasion({ id: 1, distance: 5, vehicleSpeed: 22, closingSpeed: 0 }), null);
  assert.equal(choosePedestrianEvasion({ id: 1, distance: 5, vehicleSpeed: 22 }).style, 'dive');
});

test('evasion offers distinct deterministic sidestep, dive and scramble reactions', () => {
  const styles = [0, 1, 2].map(id => choosePedestrianEvasion({ id, distance: 3, vehicleSpeed: 24 }).style);
  assert.deepEqual(styles, ['sidestep', 'dive', 'scramble']);
  const dive = choosePedestrianEvasion({ id: 1, distance: 3, vehicleSpeed: 24 });
  assert.ok(dive.lift > 0.5 && dive.duration > 0.6);
});

test('impact reactions vary in knockback, tumble and recovery timing', () => {
  const reactions = [0, 1, 2, 3].map(id => createPedestrianImpactReaction({ id, heading: 0, speed: 18 }));
  assert.deepEqual(reactions.map(item => item.style), ['stumble', 'spin', 'knockback', 'tumble']);
  assert.ok(reactions[2].vz > reactions[0].vz);
  assert.ok(reactions[3].lift > reactions[0].lift);
  assert.ok(reactions.every(item => item.duration > 0.8 && Number.isFinite(item.vx) && Number.isFinite(item.vz)));
});

test('resident destinations are selected from nearby meaningful places and remain deterministic', () => {
  const destinations = [{ id: 'market', x: 10, z: 0 }, { id: 'clinic', x: 30, z: 0 }, { id: 'park', x: 50, z: 0 }];
  const a = chooseResidentDestination({ id: 3, visit: 1, x: 0, z: 0, destinations });
  const b = chooseResidentDestination({ id: 3, visit: 1, x: 0, z: 0, destinations });
  assert.deepEqual(a, b);
  assert.ok(destinations.some(item => item.id === a.id));
  assert.equal(chooseResidentDestination({ x: 0, z: 0, destinations: [] }), null);
});

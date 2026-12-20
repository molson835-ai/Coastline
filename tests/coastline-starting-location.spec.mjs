import test from 'node:test';
import assert from 'node:assert/strict';
import { chooseStartingVehicle } from '../world-engine.js';

test('chooses the drivable car closest to the populated city center', () => {
  const edgeCar = { kind: 'car', x: -592, z: -508, drivable: true };
  const cityCar = { kind: 'car', x: -192, z: -108, drivable: true };
  const otherCar = { kind: 'car', x: 408, z: 492, drivable: true };
  const aircraft = { kind: 'aircraft', x: 1, z: 1, drivable: true };

  assert.equal(chooseStartingVehicle([edgeCar, aircraft, otherCar, cityCar]), cityCar);
});

test('does not choose non-drivable cars when a drivable car exists', () => {
  const disabled = { kind: 'car', x: 0, z: 0, drivable: false };
  const available = { kind: 'car', x: 120, z: 80, drivable: true };
  assert.equal(chooseStartingVehicle([disabled, available]), available);
});

test('falls back to the first car if no drivable car is available', () => {
  const first = { kind: 'car', x: 800, z: 800, drivable: false };
  const second = { kind: 'car', x: 0, z: 0, drivable: false };
  assert.equal(chooseStartingVehicle([first, second]), first);
});

test('returns null when no car exists', () => {
  assert.equal(chooseStartingVehicle([{ kind: 'aircraft', drivable: true }]), null);
});

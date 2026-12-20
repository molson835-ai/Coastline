import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { getCoastlineMountProfile, getCoastlineMountGait, getCoastlineAnimalAudioProfile, isCoastlineVehicleEngineAudioAllowed } from '../coastline-mount-behavior.js';
const read = path => readFile(new URL('../' + path, import.meta.url), 'utf8');

test('horse and ostrich have distinct, controllable animal movement profiles', () => {
  const horse = getCoastlineMountProfile('horse'), ostrich = getCoastlineMountProfile('ostrich');
  assert.ok(horse.maxSpeed > 0 && horse.maxSpeed <= 13);
  assert.ok(ostrich.maxSpeed > horse.maxSpeed && ostrich.maxSpeed <= 17);
  assert.ok(horse.acceleration > 0 && ostrich.acceleration > 0);
  assert.ok(horse.collisionRadius > 0 && ostrich.collisionRadius > 0);
  assert.notEqual(horse.turnRate, ostrich.turnRate);
  assert.equal(getCoastlineMountProfile('car'), null);
});

test('mount gait switches cleanly between idle, walk and run', () => {
  assert.equal(getCoastlineMountGait('horse', 0).state, 'idle');
  assert.equal(getCoastlineMountGait('horse', 2).state, 'walk');
  assert.equal(getCoastlineMountGait('horse', 10).state, 'run');
  assert.equal(getCoastlineMountGait('ostrich', 0).state, 'idle');
  assert.equal(getCoastlineMountGait('ostrich', 8).state, 'run');
});

test('animals request natural footfalls and never request engine audio', () => {
  for (const kind of ['horse', 'ostrich']) {
    const idle = getCoastlineAnimalAudioProfile(kind, 0), moving = getCoastlineAnimalAudioProfile(kind, 8);
    assert.equal(idle.engine, false); assert.equal(moving.engine, false);
    assert.equal(idle.footsteps, false); assert.equal(moving.footsteps, true);
    assert.ok(moving.intervalMs > 0); assert.ok(moving.gain > 0);
  }
  assert.equal(isCoastlineVehicleEngineAudioAllowed({ kind: 'horse', isMount: true }), false);
  assert.equal(isCoastlineVehicleEngineAudioAllowed({ kind: 'ostrich', isMount: true }), false);
  assert.equal(isCoastlineVehicleEngineAudioAllowed({ kind: 'car' }), true);
});

test('runtime keeps mount engine and road noise muted and synthesizes hoof/footfall transients', async () => {
  const [game, wildlife] = await Promise.all([read('game-v3.html'), read('coastline-wildlife-assets.js')]);
  assert.ok(game.includes('isCoastlineVehicleEngineAudioAllowed'));
  assert.ok(game.includes('getCoastlineAnimalAudioProfile'));
  assert.ok(game.includes('animalNoiseBuffer'));
  assert.ok(game.includes("filter.type='lowpass'"));
  assert.ok(game.includes("vehicle&&(vehicle.isMount||getCoastlineMountProfile(vehicle.kind))"));
  assert.ok(wildlife.includes('updateMountAnimation(v,dt)'));
  assert.ok(wildlife.includes('getCoastlineMountGait'));
  assert.ok(!wildlife.includes('v.animationActions.walk||=firstAction'));
  assert.ok(!wildlife.includes('v.animationActions.run||=firstAction'));
  assert.ok(wildlife.includes('v.animationActions[state]'));
  assert.ok(wildlife.includes('proceduralGaitPhase'));
});

test('player hair is fitted from the loaded character bounds and named head pivot', async () => {
  const [game, wardrobe] = await Promise.all([read('game-v3.html'), read('coastline-homey-house-interior.js')]);
  assert.ok(game.includes("avatarHead.name='head'"));
  assert.ok(game.includes('avatarHead.add(avatarHair)'));
  assert.ok(wardrobe.includes('coastline-avatar-base-hair'));
  assert.ok(wardrobe.includes("head.getObjectByName('avatar-head-skin')||head"));
  assert.ok(wardrobe.includes('new THREE.Box3().setFromObject(headMesh)'));
  assert.ok(wardrobe.includes('headBounds.getSize(new THREE.Vector3())'));
  assert.ok(wardrobe.includes('Math.max(headSize.x,headSize.z)*.5'));
  assert.ok(!wardrobe.includes('actorHeight*.065'));
  assert.ok(wardrobe.includes('head.worldToLocal(skullWorld)'));
  assert.ok(wardrobe.includes('group.userData.coastlineHairFit'));
  assert.ok(!wardrobe.includes("sphere('cap',0,.24,0,.225,.245,.225)"));
});

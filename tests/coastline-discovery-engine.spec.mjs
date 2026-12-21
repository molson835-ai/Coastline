import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DISCOVERY_CATALOG,
  chooseDiscoveryPlacements,
  getDiscoveredEntries,
} from '../coastline-discovery-engine.js';

const worldModel = {
  inBounds: (x, z, margin = 0) => Math.abs(x) <= 750 - margin && Math.abs(z) <= 750 - margin,
  regionAt: (x, z) => Math.abs(x) > 660 || Math.abs(z) > 660 ? 'highway-edge' : Math.hypot(x, z) < 260 ? 'city' : Math.hypot(x, z) < 470 ? 'suburbs' : 'countryside',
  isRoadCorridor: (x, z, extra = 0) => {
    const offset = value => Math.abs(value - Math.round(value / 200) * 200);
    return offset(x) <= 7.5 + extra || offset(z) <= 7.5 + extra;
  },
};

test('catalogue contains eight unique, complete discoveries including a three-stage secret chain', () => {
  assert.equal(DISCOVERY_CATALOG.length, 8);
  assert.equal(new Set(DISCOVERY_CATALOG.map(item => item.id)).size, 8);
  const secretStages = DISCOVERY_CATALOG.filter(item => item.secretStage);
  assert.deepEqual(secretStages.map(item => item.secretStage.stageId), ['radio-fragment', 'distant-glimmer', 'old-access-road'].sort((a,b) => ['distant-glimmer','radio-fragment','old-access-road'].indexOf(a) - ['distant-glimmer','radio-fragment','old-access-road'].indexOf(b)));
  assert.ok(secretStages.every(item => item.secretStage.secretId === 'creekside-lights'));
  assert.ok(secretStages.every(item => Object.isFrozen(item.secretStage) && Object.isFrozen(item.secretStage.action)));
  for (const item of DISCOVERY_CATALOG) {
    assert.ok(item.id && item.title && item.note && item.visual);
    assert.equal(item.region, 'countryside');
    assert.ok(Number.isFinite(item.anchor.x) && Number.isFinite(item.anchor.z));
    assert.deepEqual(item.requires, []);
  }
});

test('Field Notes returns only entries already discovered', () => {
  const found = new Set(['creekside-radio', 'railway-token']);
  const memory = { hasDiscovered: id => found.has(id) };
  assert.deepEqual(getDiscoveredEntries(memory).map(item => item.id), ['creekside-radio', 'railway-token']);
  assert.deepEqual(getDiscoveredEntries({ hasDiscovered: () => false }), []);
  assert.deepEqual(getDiscoveredEntries(null), []);
});

test('placement is deterministic for the same seed and world', () => {
  const options = { seed: 'coastline-discovery-test-v1', worldModel, isBlocked: () => false };
  const first = chooseDiscoveryPlacements(options);
  const second = chooseDiscoveryPlacements(options);
  assert.deepEqual(first, second);
  assert.ok(first.length > 0);
});

test('every accepted placement is in bounds, countryside, off-road, unblocked, and spaced', () => {
  const blocked = (x, z) => Math.hypot(x - 100, z - 100) < 20;
  const placements = chooseDiscoveryPlacements({ seed: 'coastline-safe-sites-v1', worldModel, isBlocked: blocked, minSpacing: 64 });
  for (const site of placements) {
    assert.ok(worldModel.inBounds(site.x, site.z, 16));
    assert.equal(worldModel.regionAt(site.x, site.z), 'countryside');
    assert.equal(worldModel.isRoadCorridor(site.x, site.z, 12), false);
    assert.equal(blocked(site.x, site.z), false);
  }
  for (let i = 0; i < placements.length; i++) {
    for (let j = i + 1; j < placements.length; j++) {
      assert.ok(Math.hypot(placements[i].x - placements[j].x, placements[i].z - placements[j].z) >= 64);
    }
  }
});

test('placement fails closed when every candidate is blocked', () => {
  const placements = chooseDiscoveryPlacements({ seed: 'blocked-world', worldModel, isBlocked: () => true });
  assert.deepEqual(placements, []);
});

test('placement fails closed when the world model is incomplete', () => {
  assert.deepEqual(chooseDiscoveryPlacements({ seed: 'no-world', worldModel: {}, isBlocked: () => false }), []);
});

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

test('catalogue contains six unique, complete, independent discoveries', () => {
  assert.equal(DISCOVERY_CATALOG.length, 6);
  assert.equal(new Set(DISCOVERY_CATALOG.map(item => item.id)).size, 6);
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

test('custom clue placement uses the same world bounds, region, road and collision guards', () => {
  const clue = {
    id: 'creekside-light',
    title: 'A light beyond the creek',
    visual: 'light',
    region: 'countryside',
    anchor: { x: -565, z: 545 },
    note: 'A light appears where no road is marked.',
  };
  const blocked = (x, z) => Math.hypot(x - clue.anchor.x, z - clue.anchor.z) < 10;
  const placements = chooseDiscoveryPlacements({
    entries: [clue],
    seed: 'creekside-light-v1',
    worldModel,
    isBlocked: blocked,
    minSpacing: 0,
  });
  assert.equal(placements.length, 1);
  assert.equal(placements[0].id, clue.id);
  assert.ok(worldModel.inBounds(placements[0].x, placements[0].z, 16));
  assert.equal(worldModel.regionAt(placements[0].x, placements[0].z), 'countryside');
  assert.equal(worldModel.isRoadCorridor(placements[0].x, placements[0].z, 12), false);
  assert.equal(blocked(placements[0].x, placements[0].z), false);
});

test('malformed caller-supplied clue entries fail closed', () => {
  assert.deepEqual(chooseDiscoveryPlacements({
    entries: [{ id: 'broken', region: 'countryside', anchor: null }],
    worldModel,
    isBlocked: () => false,
  }), []);
});

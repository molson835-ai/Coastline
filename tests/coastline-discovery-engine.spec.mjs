import { readFile } from 'node:fs/promises';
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

test('catalogue contains sixteen unique entries, including two gated mysteries and two non-placeable rewards', () => {
  assert.equal(DISCOVERY_CATALOG.length, 16);
  assert.equal(new Set(DISCOVERY_CATALOG.map(item => item.id)).size, 16);
  for (const item of DISCOVERY_CATALOG) {
    assert.ok(item.id && item.title && item.note && item.visual);
    assert.ok(['countryside', 'waterfront', 'city'].includes(item.region));
    assert.ok(Number.isFinite(item.anchor.x) && Number.isFinite(item.anchor.z));
    assert.deepEqual(item.requires, []);
  }
});

test('the Missing Mile Marker clues are staged and placed as real countryside discoveries', () => {
  const clues = DISCOVERY_CATALOG.filter(item => item.secretStage?.secretId === 'missing-mile-marker');
  assert.deepEqual(clues.map(item => item.secretStage.stageId), ['odd-marker', 'handwritten-map', 'forgotten-overlook']);
  assert.deepEqual(clues.map(item => item.secretStage.action.type), ['inspect', 'inspect', 'discover']);
  const placements = chooseDiscoveryPlacements({ seed: 'coastline-discovery-test-v1', worldModel, isBlocked: () => false });
  for (const clue of clues) assert.ok(placements.some(site => site.id === clue.id));
});

test('Shellwater city mystery is a three-stage, gated walking discovery chain', () => {
  const clues = DISCOVERY_CATALOG.filter(item => item.secretStage?.secretId === 'shellwater-whispers');
  assert.deepEqual(clues.map(item => item.id), ['shellwater-bell', 'shellwater-mosaic', 'shellwater-courtyard']);
  assert.deepEqual(clues.map(item => item.secretStage.stageId), ['blue-door-bell', 'three-shell-mosaic', 'hidden-courtyard']);
  assert.deepEqual(clues.map(item => item.secretStage.action.type), ['observe', 'inspect', 'discover']);
  const placements = chooseDiscoveryPlacements({ seed: 'coastline-discovery-test-v1', worldModel, isBlocked: () => false });
  for (const clue of clues) assert.ok(placements.some(site => site.id === clue.id), clue.id + ' should have a deterministic city placement');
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
  assert.equal(first.some(site => site.secretReward), false);
  assert.equal(first.length, 14);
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

test('Waterfront cave Field Notes entry is gated, non-placeable, and uses the stable cave stage', () => {
  const entry = DISCOVERY_CATALOG.find(item => item.id === 'waterfront-hidden-watercourse');
  assert.ok(entry, 'expected a Waterfront cave Field Notes entry');
  assert.equal(entry.region, 'waterfront');
  assert.equal(entry.placeable, false);
  assert.deepEqual(entry.secretStage, {
    secretId: 'waterfront-cave',
    stageId: 'hidden-watercourse',
    action: { type: 'discover', targetId: 'waterfront-hidden-watercourse' },
  });
  const placements = chooseDiscoveryPlacements({ seed: 'waterfront-cave-test', worldModel, isBlocked: () => false });
  assert.equal(placements.some(site => site.id === entry.id), false);
});

test('live discovery renderer has authored Shellwater bell and shell-mosaic props', async () => {
  const game = await readFile(new URL('../game-v3.html', import.meta.url), 'utf8');
  assert.match(game, /site\.visual==='bell'/);
  assert.match(game, /site\.visual==='mosaic'/);
  assert.match(game, /coastline-discovery-\+site\.id/);
});

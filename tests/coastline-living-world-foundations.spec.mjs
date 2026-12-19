import test from 'node:test';
import assert from 'node:assert/strict';
import { getBusinessInteriorBlueprint } from '../coastline-business-interiors.js';
import { getLandscapeDistrictAt, getLandscapeProfile, planLandscapePlacements } from '../coastline-landscape-placement.js';

test('business interiors resolve distinct archetypes and purpose-built fixture plans', () => {
  const cases = [
    ['Harbor Diner', 'restaurant'],
    ['Coastline Hotel', 'hospitality'],
    ['Douglassville Medical Center', 'healthcare'],
    ['Boardwalk Arcade', 'entertainment'],
    ['Riverside Market', 'retail'],
    ['Amity Auto Service', 'automotive'],
    ['Port Warehouse', 'industrial'],
    ['City Hall', 'civic'],
  ];
  for (const [name, archetype] of cases) {
    const blueprint = getBusinessInteriorBlueprint(name, { width: 72, depth: 64, height: 28 });
    assert.equal(blueprint.archetype, archetype, name);
    assert.ok(blueprint.fixtures.length >= 5, name + ' should have a purposeful layout');
    assert.ok(blueprint.palette.floor !== blueprint.palette.wall, name + ' should have material contrast');
    assert.ok(blueprint.walkways.length > 0, name + ' should preserve circulation');
    for (const fixture of blueprint.fixtures) {
      assert.ok(Math.abs(fixture.x) + fixture.width / 2 <= blueprint.width / 2, name + ' fixture exceeds room width');
      assert.ok(Math.abs(fixture.z) + fixture.depth / 2 <= blueprint.depth / 2, name + ' fixture exceeds room depth');
    }
  }
  assert.notDeepEqual(
    getBusinessInteriorBlueprint('Harbor Diner').fixtures,
    getBusinessInteriorBlueprint('Boardwalk Arcade').fixtures,
    'different businesses must not share a generic furniture arrangement',
  );
});

test('interior dimensions scale to the exterior and preserve a usable front entrance', () => {
  const small = getBusinessInteriorBlueprint('Corner Shop', { width: 20, depth: 24, height: 8 });
  const large = getBusinessInteriorBlueprint('Convention Center', { width: 110, depth: 96, height: 50 });
  assert.ok(large.width > small.width);
  assert.ok(large.depth > small.depth);
  assert.ok(small.width <= 20 && small.depth <= 24);
  assert.ok(small.doorWidth >= 3);
  assert.ok(small.walkways.some(path => path.id === 'entry'));
  for (const fixture of small.fixtures) {
    const overlapsEntry = Math.abs(fixture.x) < small.doorWidth / 2 + fixture.width / 2
      && fixture.z + fixture.depth / 2 > small.depth * .2;
    assert.equal(overlapsEntry, false, 'fixtures must not block the entry-to-room route');
  }
});

test('landscape profiles give districts distinct, locally appropriate vegetation', () => {
  const downtown = getLandscapeProfile('downtown');
  const residential = getLandscapeProfile('residential');
  const waterfront = getLandscapeProfile('waterfront');
  const rural = getLandscapeProfile('rural');
  const port = getLandscapeProfile('port');
  assert.notDeepEqual(downtown.species, rural.species);
  assert.ok(residential.species.some(species => /shade|ornamental|hedge/i.test(species)));
  assert.ok(waterfront.species.some(species => /dune|beach|salt/i.test(species)));
  assert.ok(waterfront.species.includes('driftwood') && waterfront.species.includes('beachgrass'));
  assert.ok(downtown.species.includes('planter') && downtown.species.includes('tree-pit'));
  assert.ok(residential.species.includes('flower-bed') && residential.species.includes('hedge'));
  assert.ok(port.species.includes('drainage-rock') && port.species.includes('hardy-grass'));
  assert.ok(port.species.some(species => /salt|wind|scrub/i.test(species)));
  assert.ok(rural.species.some(species => /oak|maple|field|pine/i.test(species)));
});

test('landscape placements are deterministic, terrain-aware and clear of authored blockers', () => {
  const options = {
    regionId: 'residential',
    seed: 4815,
    count: 90,
    bounds: { minX: -100, maxX: 100, minZ: -100, maxZ: 100 },
    terrainAt: (x, z) => ({ height: Math.sin(x / 30) + Math.cos(z / 25), slope: Math.abs(Math.sin(x / 30)) * .4 }),
    isBlocked: (x, z) => Math.abs(x) < 12 || (x > 30 && z > 30),
    minSpacing: 3.2,
  };
  const first = planLandscapePlacements(options);
  const second = planLandscapePlacements(options);
  assert.deepEqual(first, second);
  assert.ok(first.length >= 20 && first.length <= options.count);
  assert.ok(first.every(item => Number.isFinite(item.x) && Number.isFinite(item.y) && Number.isFinite(item.z)));
  assert.ok(first.every(item => !(Math.abs(item.x) < 12)));
  assert.ok(first.every(item => !(item.x > 30 && item.z > 30)));
  for (let i = 0; i < first.length; i++) {
    for (let j = i + 1; j < first.length; j++) {
      assert.ok(Math.hypot(first[i].x - first[j].x, first[i].z - first[j].z) >= options.minSpacing - 1e-6);
    }
  }
});

test('landscape sampler rejects steep terrain and remains bounded when every candidate is blocked', () => {
  const steep = planLandscapePlacements({
    regionId: 'rural', seed: 7, count: 20,
    bounds: { minX: -30, maxX: 30, minZ: -30, maxZ: 30 },
    terrainAt: () => ({ height: 4, slope: 1.2 }),
    isBlocked: () => false,
  });
  assert.deepEqual(steep, []);
  const blocked = planLandscapePlacements({
    regionId: 'port', seed: 7, count: 20,
    bounds: { minX: -30, maxX: 30, minZ: -30, maxZ: 30 },
    terrainAt: () => ({ height: 0, slope: 0 }),
    isBlocked: () => true,
  });
  assert.deepEqual(blocked, []);
});

test('world coordinates resolve to their authored landscape districts', () => {
  assert.equal(getLandscapeDistrictAt(0, 0), 'downtown');
  assert.equal(getLandscapeDistrictAt(0, 400), 'residential');
  assert.equal(getLandscapeDistrictAt(0, -400), 'waterfront');
  assert.equal(getLandscapeDistrictAt(400, 0), 'port');
  assert.equal(getLandscapeDistrictAt(-400, 0), 'rural');
});

const { test, expect } = require('@playwright/test');

test('the city has distinct architecture, storefronts, trees, residents and terrain', async ({ page }) => {
  const runtimeErrors = [];
  page.on('pageerror', error => runtimeErrors.push(error.message));
  await page.goto('/game-v3.html', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => Boolean(window.__coastlineTest), null, { timeout: 30000 });

  const world = await page.evaluate(() => {
    const api = window.__coastlineTest;
    const buildings = api.buildingRoster();
    const trees = api.treeRoster();
    const people = api.pedestrianRoster();
    const terrainSamples = [[73,81],[119,173],[337,281],[-327,271],[-411,-367],[527,-249],[615,517]]
      .map(([x,z]) => api.groundY(x,z));
    return {
      buildings,
      trees,
      people,
      terrainSamples,
      runtimeErrors: api.state().errors
    };
  });

  expect(new Set(world.buildings.map(b => b.style)).size).toBeGreaterThanOrEqual(5);
  expect(new Set(world.buildings.map(b => b.interiorArchetype)).size).toBeGreaterThanOrEqual(6);
  expect(world.buildings.some(b => b.interiorWidth > 22 && b.interiorDepth > 20)).toBe(true);
  expect(world.buildings.filter(b => Math.abs(b.exteriorRotation) > .1).every(b => Math.abs(b.interiorRotation-b.exteriorRotation) < .001)).toBe(true);
  expect(new Set(world.buildings.map(b => b.sign)).size).toBeGreaterThanOrEqual(10);
  expect(world.buildings.every(b => Boolean(b.sign))).toBe(true);

  expect(new Set(world.trees.map(t => t.variant)).size).toBeGreaterThanOrEqual(4);
  expect(new Set(world.trees.map(t => t.leaf)).size).toBeGreaterThanOrEqual(3);
  expect(new Set(world.trees.map(t => Math.round(t.height * 10))).size).toBeGreaterThan(10);
  expect(new Set(world.trees.map(t => t.visualType)).size).toBeGreaterThanOrEqual(8);
  expect(world.trees.some(t => t.variant === 'driftwood' && t.visualType === 'driftwood-log')).toBe(true);
  expect(world.trees.some(t => t.variant === 'drainage-rock' && t.visualType === 'rock-cluster')).toBe(true);
  expect(world.trees.some(t => t.variant === 'flower-bed' && t.visualType === 'flower-bed')).toBe(true);
  expect(world.trees.some(t => t.variant === 'planter' && t.visualType === 'planter-box')).toBe(true);
  expect(world.trees.some(t => t.variant === 'hedgerow' && t.visualType === 'trimmed-hedge')).toBe(true);

  // Foundation mode keeps a bounded 16-person City roster while preserving resident variety.
  expect(world.people.length).toBe(16);
  expect(new Set(world.people.map(p => p.name)).size).toBe(16);
  expect(new Set(world.people.map(p => p.story)).size).toBe(16);
  expect(new Set(world.people.map(p => JSON.stringify(p.look))).size).toBeGreaterThanOrEqual(12);
  expect(new Set(world.people.map(p => p.job)).size).toBeGreaterThanOrEqual(10);
  expect(new Set(world.people.map(p => p.activity)).size).toBeGreaterThanOrEqual(4);

  expect(Math.max(...world.terrainSamples) - Math.min(...world.terrainSamples)).toBeGreaterThan(2);
  expect(world.runtimeErrors).toEqual([]);
  expect(runtimeErrors).toEqual([]);
});

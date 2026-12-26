const { test, expect } = require('@playwright/test');

test('Creekside mystery reveals a physical trail and persistent overlook reward', async ({ page }) => {
  const runtimeErrors = [];
  page.on('pageerror', error => runtimeErrors.push(error.message));
  await page.addInitScript(() => {
    if (sessionStorage.getItem('coastline-creekside-test-seeded-v1')) return;
    localStorage.removeItem('coastline-world-memory-v1');
    sessionStorage.setItem('coastline-creekside-test-seeded-v1', '1');
  });
  await page.goto('/game-v3.html?beta=creekside-overlook', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => Boolean(window.__coastlineTest?.discoveryState), null, { timeout: 30000 });

  const initial = await page.evaluate(() => window.__coastlineTest.discoveryState());
  expect(initial.secretStages).toEqual(['distant-glimmer']);
  expect(initial.overlookVisible).toBe(false);
  const discover = async site => page.evaluate(({ x, z }) => {
    const api = window.__coastlineTest;
    api.setWalkPosition(x, z, 0);
    api.interact();
    return api.discoveryState();
  }, site);

  const glimmer = initial.sites.find(site => site.id === 'creekside-light');
  expect(glimmer.visible).toBe(true);
  const afterGlimmer = await discover(glimmer);
  expect(afterGlimmer.completedSecretStages).toEqual(['distant-glimmer']);
  expect(afterGlimmer.secretStages).toEqual(['radio-fragment']);
  expect(afterGlimmer.sites.find(site => site.id === 'creekside-radio').visible).toBe(true);

  const radio = afterGlimmer.sites.find(site => site.id === 'creekside-radio');
  const afterRadio = await discover(radio);
  expect(afterRadio.completedSecretStages).toEqual(['distant-glimmer', 'radio-fragment']);
  expect(afterRadio.secretStages).toEqual(['old-access-road']);

  const marker = afterRadio.sites.find(site => site.id === 'old-access-road');
  const completed = await discover(marker);
  expect(completed.completedSecretStages).toEqual(['distant-glimmer', 'radio-fragment', 'old-access-road']);
  expect(completed.secretStages).toEqual([]);
  expect(completed.overlookVisible).toBe(true);
  expect(completed.trailStart.x).toBeCloseTo(marker.x, 2);
  expect(completed.trailStart.z).toBeCloseTo(marker.z, 2);

  const found = await page.evaluate(({ x, z }) => {
    const api = window.__coastlineTest;
    api.setWalkPosition(x, z, 0);
    api.interact();
    return api.discoveryState();
  }, completed.overlookPosition);
  expect(found.overlookFound).toBe(true);
  expect(found.found).toContain('creekside-overlook');

  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => Boolean(window.__coastlineTest?.discoveryState), null, { timeout: 30000 });
  const restored = await page.evaluate(() => window.__coastlineTest.discoveryState());
  expect(restored.completedSecretStages).toEqual(['distant-glimmer', 'radio-fragment', 'old-access-road']);
  expect(restored.overlookVisible).toBe(true);
  expect(restored.overlookFound).toBe(true);
  await page.locator('#fieldNotesButton').click();
  await expect(page.locator('#fieldNotesPanel')).toContainText('The Overlook Above the Creek');
  expect(runtimeErrors).toEqual([]);
  expect(await page.evaluate(() => window.__coastlineTest.state().errors)).toEqual([]);
});

test('legacy Creekside Radio save migrates without losing its Field Note', async ({ page }) => {
  await page.goto('/game-v3.html?beta=creekside-legacy', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => Boolean(window.__coastlineTest), null, { timeout: 30000 });
  await page.evaluate(() => {
    localStorage.setItem('coastline-world-memory-v1', JSON.stringify({
      discoveries: ['creekside-radio'],
      flags: {},
      relationships: {},
      history: [{ type: 'discovery', id: 'creekside-radio' }]
    }));
  });
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => Boolean(window.__coastlineTest?.discoveryState), null, { timeout: 30000 });
  const restored = await page.evaluate(() => window.__coastlineTest.discoveryState());
  expect(restored.completedSecretStages).toEqual(['distant-glimmer', 'radio-fragment']);
  expect(restored.secretStages).toEqual(['old-access-road']);
  expect(restored.found).toContain('creekside-radio');
  expect(restored.overlookVisible).toBe(false);
  expect(await page.evaluate(() => window.__coastlineTest.state().errors)).toEqual([]);
});

test('game opens on foot in the city grid beside the parked starter car', async ({ page }) => {
  await page.goto('/game-v3.html?beta=creekside-start', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => Boolean(window.__coastlineTest?.discoveryState), null, { timeout: 30000 });
  await expect(page.locator('#explorationSignal')).toBeVisible({ timeout: 10000 });
  await expect(page.locator('#explorationSignalText')).toContainText(/signal/i);
  await page.locator('#fieldNotesButton').click();
  await expect(page.locator('#fieldNotesLead')).toBeVisible();
  await expect(page.locator('#fieldNotesLeadClue')).toContainText('A tiny bell rings in a pattern above a faded blue door.');

  const start = await page.evaluate(() => {
    const api = window.__coastlineTest;
    const state = api.advanceTestFrame(1 / 60, 1).state;
    const car = api.parkedCarPositions().find(vehicle => Math.hypot(vehicle.x - state.x, vehicle.z - state.z) < 20);
    return { state, region: api.audioState().region, car };
  });
  expect(start.state.mode).toBe('walk');
  expect(start.region).toBe('city');
  expect(start.car).toBeTruthy();
  expect(start.car.onRoad).toBe(false);
  expect(start.state.vehicleSpeed).toBeNull();
  expect(Math.hypot(start.state.x + 132, start.state.z)).toBeLessThan(20);
});

test('Missing Mile Marker is a complete three-stage countryside mystery', async ({ page }) => {
  await page.addInitScript(() => localStorage.removeItem('coastline-world-memory-v1'));
  await page.goto('/game-v3.html?beta=missing-mile-marker', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => Boolean(window.__coastlineTest?.discoveryState), null, { timeout: 30000 });

  const initial = await page.evaluate(() => window.__coastlineTest.discoveryState());
  expect(initial.missingMileStages).toEqual(['odd-marker']);
  const completeClue = async id => {
    const site = await page.evaluate(id => window.__coastlineTest.discoveryState().sites.find(item => item.id === id), id);
    expect(site).toBeTruthy();
    expect(site.visible).toBe(true);
    return page.evaluate(({ x, z }) => {
      const api = window.__coastlineTest;
      api.setWalkPosition(x, z, 0);
      api.interact();
      return api.discoveryState();
    }, site);
  };

  const marker = await completeClue('odd-mile-marker');
  expect(marker.completedMissingMileStages).toEqual(['odd-marker']);
  expect(marker.missingMileStages).toEqual(['handwritten-map']);

  const map = await completeClue('handwritten-map');
  expect(map.completedMissingMileStages).toEqual(['odd-marker', 'handwritten-map']);
  expect(map.missingMileStages).toEqual(['forgotten-overlook']);

  const overlook = await completeClue('forgotten-overlook');
  expect(overlook.completedMissingMileStages).toEqual(['odd-marker', 'handwritten-map', 'forgotten-overlook']);
  expect(overlook.missingMileStages).toEqual([]);
  expect(overlook.found).toContain('forgotten-overlook');

  await page.locator('#fieldNotesButton').click();
  await expect(page.locator('#fieldNotesEntries')).toContainText('The Forgotten Overlook');
  expect(await page.evaluate(() => window.__coastlineTest.state().errors)).toEqual([]);
});


const { test, expect } = require('@playwright/test');

test('independent discoveries are optional and Field Notes hides undiscovered entries', async ({ page }) => {
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  await page.addInitScript(() => {
    if (sessionStorage.getItem('coastline-discovery-test-seeded-v1')) return;
    localStorage.removeItem('coastline-world-memory-v1');
    sessionStorage.setItem('coastline-discovery-test-seeded-v1', '1');
  });
  await page.goto('/game-v3.html?beta=independent-discoveries', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => Boolean(window.__coastlineTest?.discoveryState), null, { timeout: 30000 });

  const initial = await page.evaluate(() => window.__coastlineTest.discoveryState());
  expect(initial.catalogueCount).toBe(6);
  expect(initial.sites).toHaveLength(6);
  expect(initial.found).toEqual([]);
  expect(initial.sites.filter(site => site.id !== 'creekside-radio').every(site => site.visible && !site.discovered)).toBe(true);
  expect(initial.sites.find(site => site.id === 'creekside-radio').visible).toBe(false);

  await page.locator('#fieldNotesButton').click();
  const emptyNotes = await page.locator('#fieldNotesPanel').textContent();
  expect(emptyNotes).toContain('No notes yet');
  for (const site of initial.sites) expect(emptyNotes).not.toContain(site.title);
  await page.locator('#closeFieldNotes').click();

  const target = initial.sites.find(site => site.id !== 'creekside-radio');
  const result = await page.evaluate(({ x, z }) => {
    const api = window.__coastlineTest;
    api.setWalkPosition(x, z, 0);
    api.refreshActionPrompt();
    const visible = api.actionButtonVisible();
    const label = document.querySelector('#actionButton').textContent;
    api.interact();
    return { visible, label, state: api.discoveryState() };
  }, target);

  expect(result.visible).toBe(true);
  expect(result.label).toBe('USE');
  expect(result.state.found).toContain(target.id);
  expect(result.state.sites.find(site => site.id === target.id).visible).toBe(false);
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('coastline-world-memory-v1') || '{}').discoveries)).toContain(target.id);

  await page.locator('#fieldNotesButton').click();
  const foundNotes = await page.locator('#fieldNotesPanel').textContent();
  expect(foundNotes).toContain(target.title);
  for (const site of initial.sites.filter(site => site.id !== target.id)) expect(foundNotes).not.toContain(site.title);
  expect(pageErrors).toEqual([]);
});

test('discovery memory restores found objects after reload and is inactive outside City', async ({ page }) => {
  await page.addInitScript(() => {
    if (sessionStorage.getItem('coastline-discovery-test-seeded-v1')) return;
    localStorage.removeItem('coastline-world-memory-v1');
    sessionStorage.setItem('coastline-discovery-test-seeded-v1', '1');
  });
  await page.goto('/game-v3.html?beta=discovery-persistence', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => Boolean(window.__coastlineTest?.discoveryState), null, { timeout: 30000 });

  const target = await page.evaluate(() => window.__coastlineTest.discoveryState().sites.find(site => site.id !== 'creekside-radio'));
  const whileDriving = await page.evaluate(({ x, z }) => {
    const api = window.__coastlineTest;
    api.setVehiclePosition(x, z, 0);
    api.interact();
    return api.discoveryState().found;
  }, target);
  expect(whileDriving).not.toContain(target.id);

  const outsideCity = await page.evaluate(({ x, z }) => {
    const api = window.__coastlineTest;
    const originalWorld = window.__coastlineActiveWorldId;
    const originalRoot = window.__coastlineActiveWorldRoot;
    try {
      window.__coastlineActiveWorldId = 'island';
      window.__coastlineActiveWorldRoot = {};
      api.setWalkPosition(x, z, 0);
      api.refreshActionPrompt();
      const actionAvailable = api.actionButtonVisible();
      api.interact();
      return { actionAvailable, found: api.discoveryState().found };
    } finally {
      window.__coastlineActiveWorldId = originalWorld;
      window.__coastlineActiveWorldRoot = originalRoot;
      api.refreshActionPrompt();
    }
  }, target);
  expect(outsideCity.found).not.toContain(target.id);

  await page.evaluate(({ x, z }) => {
    const api = window.__coastlineTest;
    window.__coastlineActiveWorldId = 'city';
    api.setWalkPosition(x, z, 0);
    api.refreshActionPrompt();
    api.interact();
  }, target);
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => Boolean(window.__coastlineTest?.discoveryState), null, { timeout: 30000 });
  const restored = await page.evaluate(id => {
    const state = window.__coastlineTest.discoveryState();
    return { found: state.found, site: state.sites.find(item => item.id === id) };
  }, target.id);
  expect(restored.found).toContain(target.id);
  expect(restored.site.visible).toBe(false);
  await page.locator('#fieldNotesButton').click();
  await expect(page.locator('#fieldNotesPanel')).toContainText(target.title);
});

test('creekside mystery requires observing the glimmer before inspecting the radio and restores through save memory', async ({ page }) => {
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  await page.addInitScript(() => {
    if (sessionStorage.getItem('coastline-creekside-test-seeded-v1')) return;
    localStorage.removeItem('coastline-world-memory-v1');
    sessionStorage.setItem('coastline-creekside-test-seeded-v1', '1');
  });
  await page.goto('/game-v3.html?beta=creekside-mystery', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => Boolean(window.__coastlineTest?.discoveryState), null, { timeout: 30000 });

  const initial = await page.evaluate(() => window.__coastlineTest.discoveryState());
  expect(initial.secretClues).toHaveLength(1);
  expect(initial.secretClues[0].visible).toBe(true);
  expect(initial.secretCompleted).toEqual([]);
  const radioBefore = initial.sites.find(site => site.id === 'creekside-radio');
  expect(radioBefore.visible).toBe(false);

  const afterGlimmer = await page.evaluate(({ x, z }) => {
    const api = window.__coastlineTest;
    api.setWalkPosition(x, z, 0);
    api.refreshActionPrompt();
    const usable = api.actionButtonVisible();
    api.interact();
    return { usable, state: api.discoveryState() };
  }, initial.secretClues[0]);
  expect(afterGlimmer.usable).toBe(true);
  expect(afterGlimmer.state.secretCompleted).toEqual(['distant-glimmer']);
  expect(afterGlimmer.state.secretClues[0].visible).toBe(false);
  expect(afterGlimmer.state.sites.find(site => site.id === 'creekside-radio').visible).toBe(true);

  await page.locator('#fieldNotesButton').click();
  await expect(page.locator('#fieldNotesPanel')).toContainText('A Light Beyond the Creek');
  await page.locator('#closeFieldNotes').click();

  const radio = afterGlimmer.state.sites.find(site => site.id === 'creekside-radio');
  const afterRadio = await page.evaluate(({ x, z }) => {
    const api = window.__coastlineTest;
    api.setWalkPosition(x, z, 0);
    api.refreshActionPrompt();
    const usable = api.actionButtonVisible();
    api.interact();
    return { usable, state: api.discoveryState() };
  }, radio);
  expect(afterRadio.usable).toBe(true);
  expect(afterRadio.state.secretCompleted).toEqual(['distant-glimmer', 'radio-fragment']);
  expect(afterRadio.state.found).toContain('creekside-radio');
  expect(afterRadio.state.sites.find(site => site.id === 'creekside-radio').visible).toBe(false);

  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => Boolean(window.__coastlineTest?.discoveryState), null, { timeout: 30000 });
  const restored = await page.evaluate(() => window.__coastlineTest.discoveryState());
  expect(restored.secretCompleted).toEqual(['distant-glimmer', 'radio-fragment']);
  expect(restored.sites.find(site => site.id === 'creekside-radio').visible).toBe(false);
  await page.locator('#fieldNotesButton').click();
  await expect(page.locator('#fieldNotesPanel')).toContainText('A Light Beyond the Creek');
  await expect(page.locator('#fieldNotesPanel')).toContainText('Creekside Radio');
  expect(pageErrors).toEqual([]);
});

test('legacy radio discovery is migrated into completed mystery stages instead of being hidden as unfinished', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('coastline-world-memory-v1', JSON.stringify({
      discoveries: ['creekside-radio'],
      flags: { 'discovery:creekside-radio': true },
    }));
  });
  await page.goto('/game-v3.html?beta=creekside-mystery-legacy', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => Boolean(window.__coastlineTest?.discoveryState), null, { timeout: 30000 });
  const state = await page.evaluate(() => window.__coastlineTest.discoveryState());
  expect(state.secretCompleted).toEqual(['distant-glimmer', 'radio-fragment']);
  expect(state.found).toContain('creekside-radio');
  expect(state.sites.find(site => site.id === 'creekside-radio').visible).toBe(false);
  expect(state.secretClues).toHaveLength(0);
});

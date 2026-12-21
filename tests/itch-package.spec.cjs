const { test, expect } = require('@playwright/test');

test('packaged itch.io root entry boots with local gameplay modules and retro-comic world rendering', async ({ page }) => {
  const pageErrors = [];
  const consoleErrors = [];
  const failedRequests = [];
  page.on('pageerror', error => pageErrors.push({ message: error.message, stack: error.stack }));
  page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()); });
  page.on('requestfailed', request => failedRequests.push(`${request.url()} :: ${request.failure()?.errorText || 'request failed'}`));
  const vehiclePackResponse = await page.request.get('/assets/Free%20Low%20Poly%20Vehicles%20Pack%20by%20Rgsdev.zip');
  expect(vehiclePackResponse.ok(), 'RGSDev replacement vehicle pack should be present in the packaged output').toBe(true);
  const characterResponse = await page.request.get('/assets/grab3d-cozy-character.glb');
  expect(characterResponse.ok(), 'Cozy replacement character should be present in the packaged output').toBe(true);
  const assetModuleResponse = await page.request.get('/coastline-asset-swap.js');
  expect(assetModuleResponse.ok(), 'replacement asset loader should be present in the packaged output').toBe(true);
  await page.addInitScript(() => {
    window.__coastlineBootErrors = [];
    addEventListener('error', event => window.__coastlineBootErrors.push({ message: event.message, filename: event.filename, line: event.lineno, column: event.colno }));
  });
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  try { await page.waitForFunction(() => Boolean(window.__coastlineTest), null, { timeout: 30000 }); }
  catch (error) { throw new Error(`Packaged Coastline failed to boot. pageErrors=${JSON.stringify(pageErrors)} consoleErrors=${JSON.stringify(consoleErrors)} failedRequests=${JSON.stringify(failedRequests)} windowErrors=${JSON.stringify(await page.evaluate(() => window.__coastlineBootErrors || []))} original=${error.message}`); }
  await expect(page.locator('canvas').first()).toBeAttached();
  await expect(page.locator('#mode')).toHaveText('ON FOOT');

  const systems = await page.evaluate(() => {
    const api = window.__coastlineTest;
    return {
      state: api.state(),
      livingWorld: api.livingWorldState(),
      npcSlice: api.npcWorldSliceState(),
      reputation: api.playerReputationState(),
      socialRumors: api.socialRumorState(),
      socialRumorRules: api.socialRumorRules()
    };
  });
  expect(systems.state.errors).toEqual([]);
  expect(systems.state.mode).toBe('walk');
  expect(systems.livingWorld.rules).toBeTruthy();
  expect(systems.npcSlice).toBeTruthy();
  expect(systems.reputation).toBeTruthy();
  expect(systems.socialRumors.people.length).toBe(16); // aligns the dormant rumor roster with the enforced pedestrian budget
  expect(systems.socialRumorRules.noGlobalOmniscience).toBe(true);

  const retroComic = await page.evaluate(() => window.__coastlineTest.retroComicState?.() ?? null);
  expect(retroComic, 'packaged game should expose retro-comic rendering state').not.toBeNull();
  expect(retroComic.version).toBe('retro-comic-3d-v1');
  expect(retroComic.enabled).toBe(true);
  expect(retroComic.rampSteps).toBe(4);
  expect(retroComic.terrainMaterial).toBe(true);
  expect(retroComic.roadMaterial).toBe(true);
  expect(retroComic.sharedRamp).toBe(true);
  expect(retroComic.heroMaterialsPreserved).toBe(true);
  expect(retroComic.environmentMaterialsStylized).toBe(true);
  expect(retroComic.pixelTextureBlockSize).toBe(4);
  expect(retroComic.pixelTextureSampling).toBe(true);
  expect(await page.locator('.hud').evaluate(element => element instanceof HTMLElement && element.tagName !== 'CANVAS')).toBe(true);

  expect(pageErrors).toEqual([]);
  expect(consoleErrors.filter(message => !/favicon|third-party cookie/i.test(message))).toEqual([]);
});

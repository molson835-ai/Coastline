const { test, expect } = require('@playwright/test');

test('public beta launcher opens the feature-rich open-world runtime', async ({ page }) => {
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await page.waitForURL(url => url.pathname.endsWith('/game-v3.html') && /^202610\d+/.test(url.searchParams.get('beta') || ''), { timeout: 15000 });
  await expect(page.locator('canvas').first()).toBeAttached({ timeout: 20000 });
  await expect(page.locator('#mode')).toHaveText('ON FOOT');
  await expect(page.locator('#coastMap')).toHaveCount(0);
  await expect(page.getByText('TAP MAP · SET DESTINATION')).toHaveCount(0);
  expect(pageErrors, 'uncaught errors while launching the public beta').toEqual([]);
});

test('Coastline boots, exits a vehicle, shows the avatar, and supports walking turns', async ({ page }) => {
  const pageErrors = [];
  const consoleErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()); });
  const failedRequests = [];
  page.on('requestfailed', request => failedRequests.push(`${request.url()} :: ${request.failure()?.errorText || 'request failed'}`));
  await page.goto('/game-v3.html', { waitUntil: 'domcontentloaded' });
  try { await expect(page.locator('canvas').first()).toBeAttached({ timeout: 12000 }); }
  catch (error) { throw new Error(`Coastline did not create a canvas. pageErrors=${JSON.stringify(pageErrors)} consoleErrors=${JSON.stringify(consoleErrors)} failedRequests=${JSON.stringify(failedRequests)}; original=${error.message}`); }
  await page.evaluate(() => window.__coastlineTest.enterRideable('car'));
  await expect(page.locator('#mode')).toHaveText('DRIVING');
  await page.waitForTimeout(5000);
  expect(pageErrors, 'uncaught JavaScript errors during startup').toEqual([]);
  expect(consoleErrors.filter(text => !/favicon|third-party cookie/i.test(text)), 'browser console errors').toEqual([]);
  await page.locator('#actionButton').click();
  await expect(page.locator('#mode')).toHaveText('ON FOOT');
  await expect(page.locator('#actionButton')).toHaveText('USE');
  const afterExit = await page.evaluate(() => window.__coastlineTest.state());
  expect(afterExit.avatarVisible, 'avatar should be visible on foot').toBe(true);
  expect(afterExit.buildingCount).toBeGreaterThan(10);
  expect(afterExit.vehicleCount).toBeGreaterThan(1);
  const openWalk = await page.evaluate(() => window.__coastlineTest.findOpenWalkPosition());
  expect(openWalk, 'a clear walking spawn should exist').not.toBeNull();
  await page.evaluate(({ x, z }) => window.__coastlineTest.setWalkPosition(x, z, 0), openWalk);
  const walkStart = await page.evaluate(() => window.__coastlineTest.state());
  await page.evaluate(() => window.__coastlineTest.keyDown('w'));
  await page.evaluate(() => window.__coastlineTest.advanceTestFrame(1/60, 60));
  await page.evaluate(() => window.__coastlineTest.keyUp('w'));
  const afterWalk = await page.evaluate(() => window.__coastlineTest.state());
  expect(Math.hypot(afterWalk.x - walkStart.x, afterWalk.z - walkStart.z), 'W should move the player in open ground').toBeGreaterThan(0.2);
  await page.evaluate(() => window.__coastlineTest.keyDown('a'));
  await page.evaluate(() => window.__coastlineTest.advanceTestFrame(1/60, 48));
  await page.evaluate(() => window.__coastlineTest.keyUp('a'));
  const afterTurn = await page.evaluate(() => window.__coastlineTest.state());
  expect(Math.abs(afterTurn.heading - afterWalk.heading), 'A should turn the avatar/camera').toBeGreaterThan(0.05);
  expect(pageErrors, 'uncaught JavaScript errors after interactions').toEqual([]);
});

test('on-foot default speed equals former run speed in both directions and no run button remains', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/game-v3.html?beta=default-walk-speed', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => Boolean(window.__coastlineTest), null, { timeout: 20000 });
  const open = await page.evaluate(() => window.__coastlineTest.findOpenWalkPosition());
  expect(open, 'an open walking test position should exist').not.toBeNull();
  await page.evaluate(({ x, z }) => window.__coastlineTest.setWalkPosition(x, z, 0), open);
  await expect(page.locator('[data-k="shift"][data-foot-only]')).toHaveCount(0);
  const move = async (key) => {
    await page.evaluate(({ x, z }) => window.__coastlineTest.setWalkPosition(x, z, 0), open);
    const before = await page.evaluate(() => window.__coastlineTest.state());
    await page.evaluate(key => window.__coastlineTest.keyDown(key), key);
    await page.evaluate(() => window.__coastlineTest.advanceTestFrame(1/60, 30));
    await page.evaluate(key => window.__coastlineTest.keyUp(key), key);
    const after = await page.evaluate(() => window.__coastlineTest.state());
    return Math.hypot(after.x - before.x, after.z - before.z);
  };
  const forwardDistance = await move('w');
  const backwardDistance = await move('s');
  expect(forwardDistance, 'forward movement should use former run speed').toBeGreaterThan(2.5);
  expect(backwardDistance, 'backward movement should use former run speed').toBeGreaterThan(2.5);
});

test('vehicle accelerates forward and reverse builds usable negative speed', async ({ page }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/game-v3.html?beta=vehicle-controls-regression', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => Boolean(window.__coastlineTest), null, { timeout: 20000 });
  const roadStart = await page.evaluate(() => {
    const api = window.__coastlineTest;
    const roster = api.vehicleRoster();
    for (let x = -600; x <= 600; x += 200) for (let z = -600; z <= 580; z += 20) {
      const laneSamples = Array.from({ length: 7 }, (_, i) => z + i * 2);
      const clear = laneSamples.every(sampleZ => !api.buildingBlocked(x, sampleZ, 2)) && !roster.some(v => laneSamples.some(sampleZ => Math.hypot(v.x - x, v.z - sampleZ) < 10));
      if (clear && api.worldModel.isRoadCorridor(x, z) && api.worldModel.isRoadCorridor(x, z + 12)) return { x, z };
    }
    throw new Error('Could not locate a clear straight road lane for controls regression');
  });
  const resetCar = () => page.evaluate(({ x, z }) => window.__coastlineTest.setVehiclePosition(x, z, 0), roadStart);
  await resetCar(); await page.evaluate(() => window.__coastlineTest.keyDown('w')); await page.evaluate(() => window.__coastlineTest.advanceTestFrame(1/60, 30)); await page.evaluate(() => window.__coastlineTest.keyUp('w'));
  const movingForward = await page.evaluate(() => window.__coastlineTest.state());
  expect(movingForward.vehicleSpeed, 'W should accelerate the car forward').toBeGreaterThan(2);
  expect(Math.hypot(movingForward.x - roadStart.x, movingForward.z - roadStart.z), 'W should move the car along the clear road').toBeGreaterThan(0.5);
  await resetCar(); await page.evaluate(() => window.__coastlineTest.keyDown('s')); await page.evaluate(() => window.__coastlineTest.advanceTestFrame(1/60, 35)); await page.evaluate(() => window.__coastlineTest.keyUp('s'));
  const reversing = await page.evaluate(() => window.__coastlineTest.state());
  expect(reversing.vehicleSpeed, 'S should build useful reverse speed').toBeLessThan(-2.5);
  expect(errors, 'vehicle controls should not introduce runtime errors').toEqual([]);
});

test('cash balance persists across reloads independently of landmark discovery', async ({ page }) => {
  test.setTimeout(75000);
  await page.addInitScript(() => {
    if (sessionStorage.getItem('coastline-cash-persistence-seeded-v1')) return;
    localStorage.removeItem('coastline-discovered-landmarks-v1');
    localStorage.setItem('coastline-cash-balance-v1', '375');
    sessionStorage.setItem('coastline-cash-persistence-seeded-v1', '1');
  });
  await page.goto('/game-v3.html?beta=cash-persistence-regression', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => Boolean(window.__coastlineTest), null, { timeout: 30000 });
  expect(await page.evaluate(() => window.__coastlineTest.state().cashBalance)).toBe(375);
  await page.reload({ waitUntil: 'commit' });
  await page.waitForFunction(() => Boolean(window.__coastlineTest), null, { timeout: 30000 });
  expect(await page.evaluate(() => window.__coastlineTest.state().cashBalance)).toBe(375);
  expect(await page.evaluate(() => typeof window.__coastlineTest.checkLandmarkDiscovery)).toBe('undefined');
  expect(await page.evaluate(() => localStorage.getItem('coastline-discovered-landmarks-v1'))).toBeNull();
});


test('RGSDev vehicle and Cozy character assets replace legacy runtime visuals', async ({ page }) => {
  test.setTimeout(90000);
  const errors=[];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/game-v3.html?beta=asset-swap-regression', { waitUntil:'domcontentloaded' });
  await page.waitForFunction(() => Boolean(window.__coastlineTest), null, { timeout:30000 });
  await page.waitForFunction(() => Boolean(window.__coastlineVehicleAssetSwapStatus && window.__coastlineCharacterAssetSwapStatus), null, { timeout:60000 });
  const state=await page.evaluate(()=>({vehicle:window.__coastlineVehicleAssetSwapStatus,character:window.__coastlineCharacterAssetSwapStatus,vehicles:window.__coastlineTest.vehicleAssetState()}));
  expect(state.vehicle.ok, 'RGSDev FBX pack should load').toBe(true);
  expect(state.vehicle.replaced, 'existing road cars should be replaced').toBeGreaterThan(0);
  expect(state.vehicle.models).toContain('Sedan');
  expect(state.character.ok, 'Cozy skinned character should load').toBe(true);
  expect(state.character.animations).toEqual(expect.arrayContaining(['idle','walk','run']));
  expect(state.vehicles.filter(v=>v.kind==='car').every(v=>v.model && v.model!=='neutral-fallback'), 'all road cars should use RGSDev models').toBe(true);
  expect(state.vehicles.filter(v=>v.kind!=='car' && !['horse','ostrich','bicycle','motorcycle','aircraft'].includes(v.kind)).every(v=>!v.visible && !v.drivable), 'retired legacy rideables should be disabled; current bicycle, motorcycle, aircraft, horse, and ostrich transport remains supported').toBe(true);
  expect(errors, 'asset replacement should not throw runtime errors').toEqual([]);
});

test('fresh profile starts with 1000 Coast Bucks without overwriting saved balances', async ({ page }) => {
  await page.addInitScript(() => localStorage.removeItem('coastline-cash-balance-v1'));
  await page.goto('/game-v3.html?beta=starting-cash-regression', { waitUntil: 'domcontentloaded', timeout: 30000 });
  await page.waitForFunction(() => Boolean(window.__coastlineTest), null, { timeout: 30000 });
  const state = await page.evaluate(() => ({ balance: window.__coastlineTest.state().cashBalance, hud: document.getElementById('cash')?.textContent }));
  expect(state).toEqual({ balance: 1000, hud: '1000' });
});

test('Cherry appears as a persistent companion and opens a grounded chat', async ({ page }) => {
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  await page.goto('/game-v3.html', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('canvas').first()).toBeAttached({ timeout: 15000 });
  await expect(page.locator('#cherryCompanionButton')).toBeAttached({ timeout: 10000 });
  await expect(page.locator('#cherryCompanionChat')).toBeHidden();
  const initial = await page.evaluate(() => ({
    attached: window.__coastlineCherryTest?.spriteAttached?.() ?? false,
    profile: window.__coastlineCherryTest?.profile?.() ?? null,
    hasSeparateSave: localStorage.getItem('coastline-cherry-memory-v1') !== null,
  }));
  expect(initial.attached, 'Cherry sprite should be attached to the player avatar').toBe(true);
  expect(initial.profile?.name).toBe('Cherry');
  await page.waitForFunction(() => Boolean(window.__coastlineCharacterAssetSwapStatus), null, { timeout: 30000 });
  const afterCharacterSwap = await page.evaluate(() => ({
    cherryAttached: window.__coastlineCherryTest.spriteAttached(),
    lemonade: window.__coastlineTest.electricLemonadeVisualState(),
  }));
  expect(afterCharacterSwap.cherryAttached, 'Cherry should survive player model replacement').toBe(true);
  expect(afterCharacterSwap.lemonade.auraAttached, 'player glow mesh should survive player model replacement').toBe(true);
  expect(afterCharacterSwap.lemonade.playerLightAttached, 'player glow light should survive player model replacement').toBe(true);
  await page.locator('#cherryCompanionButton').click();
  await expect(page.locator('#cherryCompanionChat')).toBeVisible();
  await expect(page.locator('#cherryCompanionChat')).toContainText('Cherry');
  await page.locator('#cherryCompanionChat input[aria-label="Message Cherry"]').fill('What have you found?');
  await page.locator('#cherryCompanionChat button[type="submit"]').click();
  await expect(page.locator('#cherryCompanionChat')).toContainText(/haven.t made any discoveries|journal/i);
  await page.locator('#cherryCompanionChat button[aria-label="Close Cherry chat"]').click();
  await expect(page.locator('#cherryCompanionChat')).toBeHidden();
  expect(pageErrors, 'Cherry should not introduce uncaught browser errors').toEqual([]);
});

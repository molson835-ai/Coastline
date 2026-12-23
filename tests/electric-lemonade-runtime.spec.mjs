import { test, expect } from '@playwright/test';

async function enterWaterfront(page) {
  await page.goto('/game-v3.html?beta=electric-lemonade-runtime', { waitUntil: 'domcontentloaded', timeout: 30000 });
  await expect(page.locator('canvas')).toBeVisible({ timeout: 30000 });
  await page.waitForFunction(() => window.__coastlineTest && window.__coastlineTransitionTest && window.__coastlineElectricLemonade, null, { timeout: 30000 });
  await page.evaluate(async () => {
    await window.__coastlineTransitionTest.transition('city-to-island');
    await window.__coastlineTransitionTest.transition('island-to-waterfront');
  });
}

async function enterCaveAutomatically(page) {
  await page.evaluate(() => window.__coastlineTest.setWalkPosition(520, 541, 0));
  await page.waitForTimeout(250);
  await page.evaluate(() => window.__coastlineTest.setWalkPosition(520, 543, Math.PI));
  await expect.poll(() => page.evaluate(() => window.__coastlineTransitionTest.status().activeWorldId), { timeout: 5000 }).toBe('electric-lemonade-dungeon');
}

async function exitCaveAutomatically(page) {
  await page.evaluate(() => window.__coastlineTest.setWalkPosition(520, 544, Math.PI));
  await page.waitForTimeout(250);
  await page.evaluate(() => window.__coastlineTest.setWalkPosition(520, 541, 0));
  await expect.poll(() => page.evaluate(() => window.__coastlineTransitionTest.status().activeWorldId), { timeout: 5000 }).toBe('waterfront');
}

test('Electric Lemonade charges exactly 10 CB, illuminates the dungeon, and glow ends on automatic CTM exit', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('coastline-cash-balance-v1', '25'));
  await enterWaterfront(page);
  const purchase = await page.evaluate(async () => {
    const test = window.__coastlineTest;
    test.setWalkPosition(520, 531.5, Math.PI);
    const canBuy = window.__coastlineElectricLemonade.canUse();
    const before = window.__coastlineElectricLemonade.state().balance;
    await window.__coastlineElectricLemonade.interact();
    document.querySelector('#coastlineLemonadeBuy')?.click();
    const afterPurchase = window.__coastlineElectricLemonade.state();
    return { canBuy, before, balance: afterPurchase.balance, glowPurchased: afterPurchase.glowPurchased };
  });
  expect(purchase).toEqual({ canBuy: true, before: 25, balance: 15, glowPurchased: true });
  await enterCaveAutomatically(page);
  const lit = await page.evaluate(() => window.__coastlineTest.electricLemonadeVisualState());
  expect(lit.auraVisible && lit.playerLightIntensity > 0 && !lit.skyVisible).toBe(true);
  await page.evaluate(async () => {
    window.__coastlineTest.setWalkPosition(524, 568, 0);
    await window.__coastlineElectricLemonade.interact();
  });
  const boots = await page.evaluate(() => window.__coastlineElectricLemonade.state());
  await exitCaveAutomatically(page);
  const exited = await page.evaluate(() => ({
    state: window.__coastlineElectricLemonade.state(),
    visual: window.__coastlineTest.electricLemonadeVisualState(),
  }));
  expect(boots.rocketBootsActive).toBe(true);
  expect(exited.visual.world).toBe('waterfront');
  expect(exited.state.glowActive).toBe(false);
  expect(exited.state.rocketBootsActive).toBe(true);
  expect(exited.visual.skyVisible).toBe(true);
});

test('cave mouth meets its portal-cut mountain shell and the dungeon provides a visible walk-through exit door', async ({ page }) => {
  await enterWaterfront(page);
  const mouth = await page.evaluate(() => {
    const root = window.__coastlineActiveWorldRoot;
    const arch = root?.getObjectByName('coastline-waterfront-cave-entrance-arch');
    const path = root?.getObjectByName('coastline-waterfront-cave-approach-path');
    const mountain = root?.getObjectByName('coastline-waterfront-cave-mountain-shell');
    const opening = root?.getObjectByName('coastline-electric-lemonade-cave-dark-opening');
    return {
      archBackZ: arch ? arch.position.z + .22 : null,
      portalPlaneZ: root?.userData?.coastlineCavePortalPlaneZ ?? null,
      pathZ: path?.position.z ?? null,
      pathFrontZ: path ? path.position.z + 5.8 : null,
      mountainFrontZ: mountain?.position.z ?? null,
      mountainDepth: mountain?.geometry?.parameters?.options?.depth ?? null,
      portalHoleCount: mountain?.geometry?.parameters?.shapes?.holes?.length ?? null,
      openingVisible: opening?.visible === true,
      legacyMountain: Boolean(root?.getObjectByName('coastline-waterfront-cave-mountain')),
    };
  });
  expect(mouth.archBackZ).toBeCloseTo(mouth.portalPlaneZ, 3);
  expect(mouth.pathZ).toBeCloseTo(mouth.portalPlaneZ - 5.8, 1);
  expect(mouth.pathFrontZ).toBeCloseTo(mouth.portalPlaneZ, 1);
  expect(mouth.mountainFrontZ).toBeCloseTo(mouth.portalPlaneZ, 3);
  expect(mouth.mountainDepth).toBe(16);
  expect(mouth.portalHoleCount).toBeGreaterThan(0);
  expect(mouth.openingVisible).toBe(true);
  expect(mouth.legacyMountain).toBe(false);

  await enterCaveAutomatically(page);
  const exit = await page.evaluate(() => {
    const root = window.__coastlineActiveWorldRoot;
    const frame = root?.getObjectByName('coastline-electric-dungeon-exit-doorway');
    const leaf = root?.getObjectByName('coastline-electric-dungeon-exit-door-leaf');
    const sign = root?.getObjectByName('coastline-electric-dungeon-exit-sign');
    return {
      frame: Boolean(frame),
      leaf: Boolean(leaf),
      sign: Boolean(sign),
      doorZ: frame?.position.z ?? null,
      leafOpen: leaf?.userData?.coastlineDoorOpen === true,
      leafWidth: leaf?.geometry?.parameters?.width ?? null,
      leafDepth: leaf?.geometry?.parameters?.depth ?? null,
      hingeRotation: leaf?.parent?.rotation?.y ?? null,
    };
  });
  expect(exit).toMatchObject({ frame: true, leaf: true, sign: true, leafOpen: true, leafWidth: 3.6, leafDepth: .16, hingeRotation: Math.PI / 2 });
  expect(exit.doorZ).toBeCloseTo(mouth.portalPlaneZ, 3);
  await exitCaveAutomatically(page);
  expect(await page.evaluate(() => window.__coastlineTransitionTest.status().activeWorldId)).toBe('waterfront');
});

test('dungeon remains dark without a purchased glow and blocks an on-foot route through the walls', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('coastline-cash-balance-v1', '0'));
  await enterWaterfront(page);
  await enterCaveAutomatically(page);
  const result = await page.evaluate(() => {
    const visual = window.__coastlineTest.electricLemonadeVisualState();
    const blocked = window.__coastlineTest.buildingBlocked(504.5, 558, .45);
    return { world: visual.world, glow: visual.auraVisible, light: visual.playerLightIntensity, sky: visual.skyVisible, blocked };
  });
  expect(result).toEqual({ world: 'electric-lemonade-dungeon', glow: false, light: 0, sky: false, blocked: true });
});

test('Waterfront cave side loop is traversable and its discovery is free without Electric Lemonade', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('coastline-cash-balance-v1', '0'));
  await enterWaterfront(page);
  await enterCaveAutomatically(page);
  const result = await page.evaluate(async () => {
    const test = window.__coastlineTest;
    const route = {
      main: test.buildingBlocked(520, 560, .45),
      side: test.buildingBlocked(531, 560, .45),
      northLoop: test.buildingBlocked(531, 549, .45),
      southLoop: test.buildingBlocked(531, 575, .45),
      junction: test.buildingBlocked(526, 552, .45),
      divider: test.buildingBlocked(526, 560, .45),
    };
    test.setWalkPosition(526, 552, 0);
    test.refreshActionPrompt();
    document.getElementById('actionButton').click();
    const afterSeam = test.waterfrontCaveState();
    test.setWalkPosition(531, 565, 0);
    test.refreshActionPrompt();
    document.getElementById('actionButton').click();
    const afterDiscovery = test.waterfrontCaveState();
    return { route, afterSeam, afterDiscovery, balance: test.state().cashBalance, glow: window.__coastlineElectricLemonade.state().glowActive };
  });
  expect(result.route).toEqual({ main: false, side: false, northLoop: false, southLoop: false, junction: false, divider: true });
  expect(result.afterSeam.availableStages).toEqual(['hidden-watercourse']);
  expect(result.afterSeam.completedStages).toEqual(['mineral-seam']);
  expect(result.afterDiscovery.availableStages).toEqual([]);
  expect(result.afterDiscovery.completedStages).toEqual(['mineral-seam', 'hidden-watercourse']);
  expect(result.afterDiscovery.fieldNoteFound).toBe(true);
  expect(result.balance).toBe(0);
  expect(result.glow).toBe(false);
});


test('waterfront cave uses a single portal-cut mountain shell seated flush to the entrance arch', async ({ page }) => {
  await enterWaterfront(page);
  const state = await page.evaluate(() => {
    const root = window.__coastlineActiveWorldRoot;
    const mountain = root?.getObjectByName('coastline-waterfront-cave-mountain-shell');
    const arch = root?.getObjectByName('coastline-waterfront-cave-entrance-arch');
    const oldMountain = root?.getObjectByName('coastline-waterfront-cave-mountain');
    return {
      mountain: Boolean(mountain),
      geometryType: mountain?.geometry?.type ?? null,
      depth: mountain?.geometry?.parameters?.options?.depth ?? null,
      frontZ: mountain?.position?.z ?? null,
      archZ: arch ? arch.position.z + (arch.geometry?.parameters?.options?.depth ?? 0) : null,
      portalHoleCount: mountain?.geometry?.parameters?.shapes?.holes?.length ?? null,
      oldMountain: Boolean(oldMountain),
    };
  });
  expect(state.mountain).toBe(true);
  expect(state.geometryType).toBe('ExtrudeGeometry');
  expect(state.depth).toBeGreaterThan(8);
  expect(state.frontZ).toBeCloseTo(state.archZ, 3);
  expect(state.portalHoleCount).toBeGreaterThan(0);
  expect(state.oldMountain).toBe(false);
});

import { test, expect } from '@playwright/test';

test('City grid roads and markings stop before the landscape boundary while the bridge corridor remains open', async ({ page }) => {
  await page.goto('/game-v3.html?beta=city-road-edges', { waitUntil: 'domcontentloaded', timeout: 30000 });
  await expect(page.locator('canvas')).toBeVisible({ timeout: 30000 });
  await page.waitForFunction(() => typeof window.__coastlineTest?.roadBoundaryState === 'function', null, { timeout: 30000 });
  const state = await page.evaluate(() => window.__coastlineTest.roadBoundaryState());
  expect(state.roadHalfLength).toBe(240);
  expect(state.markingHalfLength).toBe(222);
  expect(state.gridRoadCoordinates).toEqual([-240, -120, 0, 120, 240]);
  expect(state.bridgeApproachOpen).toBe(true);
});


test('city bridge approach road follows the terrain continuously into the bridge landing', async ({ page }) => {
  await page.goto('/game-v3.html?beta=city-road-ground-follow', { waitUntil: 'domcontentloaded', timeout: 30000 });
  await page.waitForFunction(() => typeof window.__coastlineTest?.cityBridgeApproachState === 'function', null, { timeout: 30000 });
  const state = await page.evaluate(() => window.__coastlineTest.cityBridgeApproachState());
  expect(state.maxGroundOffsetError, JSON.stringify(state)).toBeLessThan(0.025);
  expect(state.segmentCount).toBeGreaterThan(200);
  expect(state.maxGroundOffsetError).toBeLessThan(0.025);
  expect(state.startZ).toBe(-750);
  expect(state.endZ).toBe(-240);
  expect(state.landingSeamError, JSON.stringify(state)).not.toBeNull();
  expect(state.endWidth).toBeCloseTo(16, 1);
  expect(state.landingSeamError).not.toBeNull();
  expect(state.landingSeamError).toBeLessThan(0.025);
});

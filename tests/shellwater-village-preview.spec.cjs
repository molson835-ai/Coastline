const { test, expect } = require('@playwright/test');

test('Shellwater Village preview loads as a compact walk-first kawaii district', async ({ page }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/shellwater-village-preview.html');
  await page.waitForFunction(() => window.__shellwaterTest?.ready === true);
  await expect(page).toHaveTitle(/Shellwater Village/);
  await expect(page.locator('#inspect-button')).toBeVisible();
  const state = await page.evaluate(() => ({
    district: window.__shellwaterTest.districtId,
    buildings: window.__shellwaterTest.buildingCount,
    discoveries: window.__shellwaterTest.discoveryCount,
    validation: window.__shellwaterTest.validationErrors,
    canvas: document.querySelector('canvas') !== null,
  }));
  expect(state).toEqual({ district: 'kawaii-coastal-village', buildings: 7, discoveries: 5, validation: [], canvas: true });
  expect(errors).toEqual([]);
});

test('player can enter a shop and inspect a nearby discovery', async ({ page }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/shellwater-village-preview.html');
  await page.waitForFunction(() => window.__shellwaterTest?.ready === true);
  await page.evaluate(() => window.__shellwaterTest.setPlayerPosition(-25, -37));
  expect(await page.evaluate(() => window.__shellwaterTest.interact())).toBe('entered');
  const inside = await page.evaluate(() => window.__shellwaterTest.getState());
  expect(inside.inside).toBe('pearl-cafe');
  expect(inside.interiorVisible).toBe(true);
  expect(await page.evaluate(() => window.__shellwaterTest.interact())).toBe('exited');
  await page.evaluate(() => window.__shellwaterTest.setPlayerPosition(12, -64));
  expect(await page.evaluate(() => window.__shellwaterTest.interact())).toBe('discovered');
  const state = await page.evaluate(() => window.__shellwaterTest.getState());
  expect(state.discovered).toContain('harbor-message-bottle');
  expect(errors).toEqual([]);
});

test('mobile layout retains touch walking controls and inspection action', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/shellwater-village-preview.html');
  await page.waitForFunction(() => window.__shellwaterTest?.ready === true);
  await expect(page.locator('.touch')).toBeVisible();
  await expect(page.locator('[data-dir=up]')).toBeVisible();
  await expect(page.locator('#inspect-button')).toBeVisible();
});

test('keyboard movement explores on foot without activating vehicle mode', async ({ page }) => {
  await page.goto('/shellwater-village-preview.html');
  await page.waitForFunction(() => window.__shellwaterTest?.ready === true);
  const start = await page.evaluate(() => window.__shellwaterTest.getState());
  await page.keyboard.down('ArrowUp');
  await page.waitForFunction(() => window.__shellwaterTest.getState().z < -71);
  await page.keyboard.up('ArrowUp');
  const finish = await page.evaluate(() => window.__shellwaterTest.getState());
  expect(finish.z).toBeLessThan(start.z);
  expect(finish.inside).toBe(null);
});

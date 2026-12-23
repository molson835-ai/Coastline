const { test, expect } = require('@playwright/test');

test('storybook city preview boots as a walkable mobile-ready 3D island', async ({ page }) => {
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  await page.goto('/storybook-city-preview.html');
  await expect(page.locator('#loading')).toBeHidden({ timeout: 30000 });
  await expect(page.locator('canvas')).toBeVisible();
  const state = await page.waitForFunction(() => {
    const api = window.__coastlineStorybookPreview;
    return api?.ready ? { buildings: api.buildings, objects: api.sceneObjects, start: api.playerState() } : null;
  }, undefined, { timeout: 30000 }).then(handle => handle.jsonValue());
  expect(state.buildings).toBeGreaterThanOrEqual(9);
  expect(state.objects).toBeGreaterThan(100);
  expect(state.start.z).toBeLessThan(-140);
  await expect(page.locator('#currentCityLink')).toBeVisible();
  expect(await page.locator('#controls button').count()).toBe(4);
  await page.keyboard.down('w');
  await page.waitForTimeout(400);
  await page.keyboard.up('w');
  const movedZ = await page.evaluate(() => window.__coastlineStorybookPreview.playerState().z);
  expect(movedZ).toBeGreaterThan(state.start.z);
  expect(pageErrors).toEqual([]);
});

import { test, expect } from '@playwright/test';

test('keeps procedural cars visible while the replacement vehicle pack is pending', async ({ page }) => {
  let requestIntercepted = false;
  let releaseAssetRequest;
  const assetRequestGate = new Promise(resolve => { releaseAssetRequest = resolve; });

  await page.route('**/assets/Free%20Low%20Poly%20Vehicles%20Pack%20by%20Rgsdev.zip', async route => {
    requestIntercepted = true;
    await assetRequestGate;
    try { await route.abort(); } catch {}
  });

  try {
    await page.goto('/game-v3.html?beta=vehicle-asset-loading', {
      waitUntil: 'domcontentloaded',
      timeout: 30000,
    });
    await page.waitForFunction(
      () => typeof window.__coastlineTest?.vehicleAssetState === 'function',
      null,
      { timeout: 30000 },
    );
    await expect.poll(() => requestIntercepted, { timeout: 10000 }).toBe(true);

    const cars = await page.evaluate(() =>
      window.__coastlineTest.activeWorldVehicleRoster().filter(vehicle => vehicle.kind === 'car')
    );
    expect(cars.length).toBeGreaterThan(1);
    expect(cars.every(vehicle => vehicle.visible)).toBe(true);
  } finally {
    releaseAssetRequest();
  }
});

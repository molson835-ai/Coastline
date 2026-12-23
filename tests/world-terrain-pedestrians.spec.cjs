const { test, expect } = require('@playwright/test');

test('terrain sampling and all road junctions use a stable shared elevation', async ({ page }) => {
  await page.goto('/game-v3.html', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('canvas').first()).toBeAttached({ timeout: 30000 });
  await page.waitForFunction(() => Boolean(window.__coastlineTest), null, { timeout: 30000 });

  const result = await page.evaluate(() => {
    const api = window.__coastlineTest;
    api.setVehiclePosition(123,237,0);
    const state = api.state();
    return {
      roadHeights: state.roadHeights,
      junctionHeights: [[-240,-240],[-120,120],[0,0],[120,-120],[240,240]].map(([x,z]) => api.groundY(x,z)),
      offRoadHeight: api.groundY(73,81),
      onRoadHeight: api.groundY(237,200),
      vehicleY: state.vehicleY,
      vehicleGroundY: api.groundY(state.x,state.z)
    };
  });

  expect(result.roadHeights.every(y => Math.abs(y - 3.145) < 0.001)).toBe(true);
  expect(result.junctionHeights.every(y => Math.abs(y - 3.145) < 0.001)).toBe(true);
  expect(Math.abs(result.onRoadHeight - 3.13)).toBeLessThan(0.001);
  expect(Number.isFinite(result.offRoadHeight)).toBe(true);
  expect(Math.abs(result.vehicleY + 0.04 - result.vehicleGroundY)).toBeLessThan(0.001);
});

test('pedestrians have distinct impact reactions and transition into hit state', async ({ page }) => {
  await page.goto('/game-v3.html', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => Boolean(window.__coastlineTest), null, { timeout: 30000 });

  const reactions = await page.evaluate(() => {
    const api = window.__coastlineTest;
    api.triggerPedestrianHit(0);
    api.triggerPedestrianHit(1);
    return [api.pedestrianState(0), api.pedestrianState(1)];
  });

  expect(reactions[0].state).toBe('hit');
  expect(reactions[1].state).toBe('hit');
  expect(reactions[0].hitStyle).not.toBe(reactions[1].hitStyle);
  expect(reactions[0].lift).not.toBe(reactions[1].lift);
});

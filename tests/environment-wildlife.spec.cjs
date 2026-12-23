const { test, expect } = require('@playwright/test');

test('the sunset, day-night cycle and wildlife are available without a dynamic weather system', async ({ page }) => {
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  await page.goto('/game-v3.html', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => Boolean(window.__coastlineTest), null, { timeout: 30000 });
  await page.waitForFunction(() => { const state = window.__coastlineTest?.wildlifeAssetState?.(); return Boolean(state && state.totalInstances >= 6); }, null, { timeout: 30000 });

  const initial = await page.evaluate(() => {
    const api = window.__coastlineTest;
    return { sky: api.skyState(), environment: api.environmentState(), wildlife: api.wildlifeRoster(), assets: api.wildlifeAssetState() };
  });
  expect(initial.sky.theme).toBe('vice-city-sunset');
  expect(initial.sky.gradient).toContain('pink');
  expect(initial.environment.cycleMs).toBe(900000);
  expect(initial.environment.sunsetLength).toBeGreaterThanOrEqual(0.2);
  expect(initial.sky.daylight).toBeGreaterThan(0.5);\n  expect(initial.sky.sunset).toBeLessThan(0.2);
  expect(initial.sky.daylight).toBeGreaterThan(0);
  expect(initial.wildlife.filter(a => a.kind === 'horse')).toHaveLength(3);
  expect(initial.wildlife.filter(a => a.kind === 'ostrich')).toHaveLength(3);
  expect(initial.wildlife.every(a => a.rideable)).toBe(true);
  expect(initial.wildlife.some(a => a.kind === 'deer' || a.kind === 'birds')).toBe(false);
  expect(initial.assets.totalInstances).toBe(6);

  const weather = await page.evaluate(() => {
    const api = window.__coastlineTest;
    return { state: api.environmentState().weather, interval: api.environmentState().weatherInterval, rejected: ['cloudy', 'rain', 'fog'].every(kind => api.setWeather(kind) === false) };
  });
  expect(weather.state).toBe('clear');
  expect(weather.interval).toBe(Infinity);
  expect(weather.rejected).toBe(true);
  expect(pageErrors).toEqual([]);
});

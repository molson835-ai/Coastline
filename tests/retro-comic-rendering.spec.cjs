const { test, expect } = require('@playwright/test');

test('retro-comic vertical slice cel-shades terrain and roads without changing hero materials or HUD', async ({ page }) => {
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  await page.goto('/game-v3.html', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => Boolean(window.__coastlineTest), null, { timeout: 30000 });

  const style = await page.evaluate(() => window.__coastlineTest.retroComicState?.() ?? null);
  expect(style, 'the game should expose retro-comic style diagnostics').not.toBeNull();
  expect(style.version).toBe('retro-comic-3d-v1');
  expect(style.enabled).toBe(true);
  expect(style.rampSteps).toBe(4);
  expect(style.terrainMaterial).toBe(true);
  expect(style.roadMaterial).toBe(true);
  expect(style.sharedRamp).toBe(true);
  expect(style.heroMaterialsPreserved).toBe(true);
  expect(style.environmentMaterialsStylized).toBe(true);
  expect(style.pixelTextureBlockSize).toBe(4);
  expect(style.pixelTextureSampling).toBe(true);

  const hudRemainsDom = await page.locator('.hud').evaluate(element =>
    element instanceof HTMLElement && element.tagName !== 'CANVAS'
  );
  expect(hudRemainsDom).toBe(true);

  const visual = await page.evaluate(() => window.__coastlineTest.cinematicState());
  expect(visual.bloomEnabled).toBe(true);
  expect(visual.toneMapping).toBe(true);
  expect(visual.outputColorSpace).toBe(true);
  const graphics = await page.evaluate(() => window.__coastlineTest.graphicsState());
  expect(graphics.water).toBe(true);
  expect(graphics.shadows).toBe(true);
  expect(pageErrors).toEqual([]);
});

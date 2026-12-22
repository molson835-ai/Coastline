const { test, expect } = require('@playwright/test');

test('Cherry follows the explorer and offers grounded touch-friendly chat', async ({ page }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/game-v3.html?beta=cherry-companion', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => Boolean(window.__coastlineCherryTest && window.__coastlineTest), null, { timeout: 25000 });
  await expect(page.locator('#cherryCompanionButton')).toBeVisible();
  await expect(page.locator('#cherryCompanionChat')).toBeHidden();
  await page.locator('#cherryCompanionButton').click();
  await expect(page.locator('#cherryCompanionChat')).toBeVisible();
  await page.locator('[data-cherry-prompt="journal"]').click();
  // World observations can legitimately create journal entries during startup
  // (for example, a meaningful sunset transition). Accept either an empty
  // journal or a concrete observation rather than assuming no world events.
  await expect(page.locator('.cherry-messages')).toContainText(/haven[’']t made any discoveries yet|I noticed .+ around /i);
  await page.locator('[aria-label="Message Cherry"]').fill('hello');
  await page.locator('.cherry-compose button[type="submit"]').click();
  await expect(page.locator('.cherry-messages')).toContainText(/Hi! I’m Cherry/);
  await page.waitForFunction(() => Boolean(window.__coastlineCharacterAssetSwapStatus), null, { timeout: 30000 });
  const spriteState = await page.evaluate(() => ({
    attached: window.__coastlineCherryTest.spriteAttached(),
    identity: window.__coastlineCherryTest.profile().id,
    name: window.__coastlineCherryTest.profile().name,
    lemonade: window.__coastlineTest.electricLemonadeVisualState(),
  }));
  expect(spriteState.attached, 'Cherry remains attached after the avatar model swap').toBe(true);
  expect(spriteState.identity).toBe('cherry');
  expect(spriteState.name).toBe('Cherry');
  expect(spriteState.lemonade.auraAttached, 'Electric Lemonade aura remains attached').toBe(true);
  expect(spriteState.lemonade.playerLightAttached, 'Electric Lemonade point light remains attached').toBe(true);
  expect(errors, 'Cherry must not introduce browser errors').toEqual([]);
});

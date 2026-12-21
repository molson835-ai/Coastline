const { test, expect } = require('@playwright/test');

test('hero car gets one restrained comic silhouette while retaining its source material', async ({ page }) => {
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  await page.goto('/game-v3.html', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => Boolean(window.__coastlineTest && window.__coastlineVehicleAssetSwapStatus?.ok === true), null, { timeout: 30000 });
  await page.evaluate(() => window.__coastlineTest.enterRideable('car'));
  await page.waitForFunction(() => Boolean(window.__coastlinePlayer?.vehicle?.g), null, { timeout: 5000 });

  const style = await page.evaluate(() => {
    const vehicle = window.__coastlinePlayer.vehicle;
    const body = vehicle.damageParts?.body;
    const outlines = [];
    vehicle.g.traverse(node => {
      if (node.userData?.coastlineComicOutline) outlines.push(node);
    });
    const outline = outlines[0];
    const material = value => Array.isArray(value) ? value.find(Boolean) : value;
    const sourceMaterial = material(body?.material);
    const outlineMaterial = material(outline?.material);
    return {
      outlineCount: outlines.length,
      bodyIsMapped: Boolean(body?.isMesh && vehicle.materialRoles?.body?.includes(body)),
      sourceMaterialType: sourceMaterial?.type || null,
      outlineMaterialType: outlineMaterial?.type || null,
      outlineColor: outlineMaterial?.color?.getHex?.() ?? null,
      outlineUsesBackFaces: outlineMaterial?.side === window.__coastlineThree.BackSide,
      outlineDoesNotWriteDepth: outlineMaterial?.depthWrite === false,
      outlineDoesNotUseToneMapping: outlineMaterial?.toneMapped === false,
      outlineSharesBodyGeometry: outline?.geometry === body?.geometry,
      outlineSlightlyExpanded: Boolean(outline && body && Math.abs(outline.scale.x) > Math.abs(body.scale.x)),
      outlineIsSiblingOfBody: outline?.parent === body?.parent,
      outlineHasNoShadowCost: Boolean(outline && !outline.castShadow && !outline.receiveShadow),
      sourceMaterialIsNotReplaced: Boolean(sourceMaterial && sourceMaterial.type !== 'MeshBasicMaterial'),
      sourceModel: vehicle.rgsdevModelName,
      outlineMetadata: vehicle.g.userData.coastlineComicVehicleOutline || null
    };
  });

  expect(style.outlineCount).toBe(1);
  expect(style.bodyIsMapped).toBe(true);
  expect(style.sourceMaterialIsNotReplaced).toBe(true);
  expect(style.outlineMaterialType).toBe('MeshBasicMaterial');
  expect(style.outlineColor).toBe(0x101016);
  expect(style.outlineUsesBackFaces).toBe(true);
  expect(style.outlineDoesNotWriteDepth).toBe(true);
  expect(style.outlineDoesNotUseToneMapping).toBe(true);
  expect(style.outlineSharesBodyGeometry).toBe(true);
  expect(style.outlineSlightlyExpanded).toBe(true);
  expect(style.outlineIsSiblingOfBody).toBe(true);
  expect(style.outlineHasNoShadowCost).toBe(true);
  expect(style.outlineMetadata?.meshCount).toBe(1);
  expect(style.sourceModel).toBeTruthy();
  expect(pageErrors).toEqual([]);
});


test('player character gets comic shading and a styled head without changing pedestrian instances', async ({ page }) => {
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  await page.goto('/game-v3.html', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(
    () => window.__coastlineCharacterAssetSwapStatus?.ok === true,
    null,
    { timeout: 30000 }
  );

  const style = await page.evaluate(() => {
    const status = window.__coastlineCharacterAssetSwapStatus;
    const avatar = window.__coastlineAvatar;
    const actor = avatar?.userData?.cozyActor;
    const hair = [];
    actor?.root?.traverse(node => {
      if (node.userData?.coastlinePlayerHair) hair.push(node);
    });
    const toonMeshes = [];
    actor?.root?.traverse(node => {
      if (!node.isMesh) return;
      const materials = Array.isArray(node.material) ? node.material : [node.material];
      if (materials.some(material => material?.userData?.coastlinePlayerComicMaterial)) toonMeshes.push(node);
    });
    return {
      status,
      actorPresent: Boolean(actor?.root),
      hairGroupCount: hair.length,
      toonMeshCount: toonMeshes.length,
      styleMetadata: actor?.comicStyle || null,
      pedestrianComicStyleCount: status.pedestrianComicStyleCount
    };
  });

  expect(style.actorPresent).toBe(true);
  expect(style.toonMeshCount).toBeGreaterThan(0);
  expect(style.hairGroupCount).toBe(0);
  expect(style.styleMetadata?.version).toBe('retro-comic-player-v2');
  expect(style.styleMetadata?.hairAdded).toBe(false);
  expect(style.pedestrianComicStyleCount).toBe(0);
  expect(pageErrors).toEqual([]);
});

const { test, expect } = require('@playwright/test');

async function openGame(page, query) {
  await page.goto('/game-v3.html?beta=' + query, { waitUntil: 'domcontentloaded', timeout: 30000 });
  await page.waitForFunction(() => Boolean(window.__coastlineTest && window.__coastlineTransitionTest), null, { timeout: 30000 });
}

test('replacement: mobile D-pad stays authoritative and walking remains separate', async ({ page }) => {
  await openGame(page, 'replacement-mobile-steering');
  const result = await page.evaluate(() => {
    const left = document.querySelector('[data-k="a"]');
    const right = document.querySelector('[data-k="d"]');
    if (!left || !right) return { missing: true };
    left.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 77, pointerType: 'touch' }));
    const leftState = window.__coastlineTest.steeringKeyState();
    left.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 77, pointerType: 'touch' }));
    right.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 78, pointerType: 'touch' }));
    const rightState = window.__coastlineTest.steeringKeyState();
    right.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 78, pointerType: 'touch' }));
    window.__coastlineTest.setWalkPosition(0, 0, 0);
    window.__coastlineTest.keyDown('a');
    window.__coastlineTest.advanceTestFrame(1 / 60, 12);
    window.__coastlineTest.keyUp('a');
    return { leftState, rightState, walking: window.__coastlineTest.state(), joystick: Boolean(document.querySelector('[data-steer-joystick], .driveStick, .touchSteer')) };
  });
  expect(result.missing).not.toBe(true);
  expect(result.leftState.a).toBe(true); expect(result.leftState.d).toBe(false);
  expect(result.rightState.d).toBe(true); expect(result.rightState.a).toBe(false);
  expect(result.walking.mode).toBe('walk');
    expect(result.joystick).toBe(false);
});

test('replacement: authored Cozy hair receives the coverage correction without a scalp cap', async ({ page }) => {
  await openGame(page, 'replacement-hair');
  await page.waitForFunction(() => Boolean(window.__coastlineAvatar?.userData?.cozyActor), null, { timeout: 30000 });
  const result = await page.evaluate(() => {
    const root = window.__coastlineAvatar.userData.cozyActor.root;
    const hair = [];
    root.traverse(node => {
      const materials = Array.isArray(node.material) ? node.material : [node.material];
      if (node.isMesh && materials.some(material => String(material?.name || '').toLowerCase() === 'hair')) hair.push({ corrected: Boolean(node.userData.coastlineAuthoredHairCorrected), correction: node.userData.coastlineHairCorrection || null, scale: node.scale.toArray() });
    });
    return { hair, unrelatedCap: Boolean(root.getObjectByName('coastline-wardrobe-hair-cap')) };
  });
  expect(result.hair.length).toBeGreaterThan(0);
  expect(result.hair.some(item => item.corrected && item.correction?.xz === 1.98 && item.correction?.y === 1.35)).toBe(true);
  expect(result.unrelatedCap).toBe(false);
});

test('replacement: portal-cut mountain shell is flush and its doorway stays traversable', async ({ page }) => {
  await openGame(page, 'replacement-cave');
  await page.evaluate(async () => { await window.__coastlineTransitionTest.transition('city-to-island'); await window.__coastlineTransitionTest.transition('island-to-waterfront'); });
  await page.waitForFunction(() => window.__coastlineRegionRoot?.userData?.coastlineCaveVisualOwner === 'procedural-portal-cut-mountain', null, { timeout: 30000 });
  const result = await page.evaluate(() => {
    const root = window.__coastlineRegionRoot;
    const mouth = root.getObjectByName('coastline-electric-lemonade-cave-mouth');
    const shell = root.getObjectByName('coastline-waterfront-cave-mountain-shell');
    const arch = root.getObjectByName('coastline-waterfront-cave-entrance-arch');
    const aperture = mouth.getObjectByName('coastline-electric-lemonade-cave-dark-opening');
    const api = window.__coastlineTest;
    return {
      owner: root.userData.coastlineCaveVisualOwner,
      ready: root.userData.coastlineProceduralCaveReady,
      replacementLoaded: root.userData.coastlineReplacementCaveLoaded,
      shellVisible: shell?.visible === true,
      shellFrontZ: shell?.position.z ?? null,
      portalPlaneZ: root.userData.coastlineCavePortalPlaneZ ?? null,
      shellDepth: shell?.geometry?.parameters?.options?.depth ?? null,
      portalHoles: shell?.geometry?.parameters?.shapes?.holes?.length ?? 0,
      archBackZ: arch ? arch.position.z + .22 : null,
      apertureZ: aperture?.position.z ?? null,
      corridor: [538.5, 539.5, 540.5, 541.5, 542.5, 543.5, 544.5]
        .map(z => ({ z, blocked: api.buildingBlocked(520, z, .45) })),
      leftJamb: api.buildingBlocked(518.3, 542.5, .45),
      rightJamb: api.buildingBlocked(521.7, 542.5, .45),
      left: api.buildingBlocked(514, 542.5, .45),
      right: api.buildingBlocked(526, 542.5, .45),
      rear: api.buildingBlocked(520, 558, .45),
    };
  });
  expect(result.owner).toBe('procedural-portal-cut-mountain');
  expect(result.ready).toBe(true);
  expect(result.replacementLoaded).toBe(false);
  expect(result.shellVisible).toBe(true);
  expect(result.shellFrontZ).toBeCloseTo(result.portalPlaneZ, 3);
  expect(result.shellDepth).toBe(16);
  expect(result.portalHoles).toBeGreaterThan(0);
  expect(result.archBackZ).toBeCloseTo(result.shellFrontZ, 2);
  expect(result.apertureZ).toBeGreaterThan(result.shellFrontZ);
  expect(result.corridor.every(point => !point.blocked)).toBe(true);
  expect(result.leftJamb).toBe(true);
  expect(result.rightJamb).toBe(true);
  expect(result.left).toBe(true);
  expect(result.right).toBe(true);
  expect(result.rear).toBe(true);
});

test('replacement: reaching the real cave threshold invokes the existing CTM and returns coherently', async ({ page }) => {
  await openGame(page, 'replacement-ctm');
  await page.evaluate(async () => { await window.__coastlineTransitionTest.transition('city-to-island'); await window.__coastlineTransitionTest.transition('island-to-waterfront'); window.__coastlineTest.setWalkPosition(520, 541, Math.PI); });
  await page.waitForTimeout(250);
  await page.evaluate(() => window.__coastlineTest.setWalkPosition(520, 544, Math.PI));
  await expect.poll(() => page.evaluate(() => window.__coastlineTransitionTest.status().activeWorldId), { timeout: 8000 }).toBe('electric-lemonade-dungeon');
  const inside = await page.evaluate(() => ({ player: window.__coastlineTransitionTest.playerState(), door: (() => { const root = window.__coastlineActiveWorldRoot; const frame = root?.getObjectByName('coastline-electric-dungeon-exit-doorway'); const leaf = root?.getObjectByName('coastline-electric-dungeon-exit-door-leaf'); const sign = root?.getObjectByName('coastline-electric-dungeon-exit-sign'); return { frame: Boolean(frame), leaf: Boolean(leaf), sign: Boolean(sign), open: leaf?.userData?.coastlineDoorOpen === true }; })() }));
  expect(inside.door).toEqual({ frame: true, leaf: true, sign: true, open: true });
  expect(inside.player.mode).toBe('walk');
  expect(Number.isFinite(inside.player.position?.x)).toBe(true);
  await page.evaluate(() => window.__coastlineTest.setWalkPosition(520, 541, Math.PI));
  await expect.poll(() => page.evaluate(() => window.__coastlineTransitionTest.status().activeWorldId), { timeout: 8000 }).toBe('waterfront');
  const outside = await page.evaluate(() => window.__coastlineTransitionTest.playerState());
  expect(outside.mode).toBe('walk');
  expect(Number.isFinite(outside.position?.x)).toBe(true);
  expect(Number.isFinite(outside.position?.z)).toBe(true);
});

test('replacement: Electric Lemonade pedestrian is an animated active-world actor tied to the stand', async ({ page }) => {
  await openGame(page, 'replacement-lemonade');
  await page.evaluate(async () => { await window.__coastlineTransitionTest.transition('city-to-island'); await window.__coastlineTransitionTest.transition('island-to-waterfront'); });
  await page.waitForFunction(() => Boolean(window.__coastlineWaterfrontVendorActor?.root), null, { timeout: 30000 });
  const state = await page.evaluate(() => {
    const actor = window.__coastlineWaterfrontVendorActor?.root;
    const stand = window.__coastlineRegionRoot?.getObjectByName('coastline-electric-lemonade-stand');
    let meshes = 0; actor?.traverse(node => { if (node.isMesh) meshes++; });
    return { present: Boolean(actor), parentIsWorld: actor?.parent === window.__coastlineRegionRoot, stand: Boolean(stand), visible: actor?.visible !== false, mixer: Boolean(window.__coastlineWaterfrontVendorActor?.mixer), meshes };
  });
  expect(state.present).toBe(true);
  expect(state.parentIsWorld).toBe(true);
  expect(state.stand).toBe(true);
  expect(state.visible).toBe(true);
  expect(state.mixer).toBe(true);
  expect(state.meshes).toBeGreaterThan(0);
});

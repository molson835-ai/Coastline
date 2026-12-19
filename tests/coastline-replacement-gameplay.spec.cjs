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

test('replacement: cave doorway is clear while adjacent visible mountain stone remains blocked', async ({ page }) => {
  await openGame(page, 'replacement-cave');
  await page.evaluate(async () => { await window.__coastlineTransitionTest.transition('city-to-island'); await window.__coastlineTransitionTest.transition('island-to-waterfront'); });
  await page.waitForFunction(() => window.__coastlineRegionRoot?.userData?.coastlineCaveFormationPrepared === true || Boolean(window.__coastlineRegionRoot?.userData?.coastlineCaveFormationError), null, { timeout: 30000 });
  const result = await page.evaluate(() => {
    const data = window.__coastlineRegionRoot?.userData;
    const entrance = data?.coastlineCaveEntrances?.find(item => item.id === 'center');
    return {
      prepared: data?.coastlineCaveFormationPrepared === true,
      stage: data?.coastlineCaveFormationStage || null,
      formationError: data?.coastlineCaveFormationError || null,
      entrance: entrance || null,
      entranceBlocked: entrance ? window.__coastlineTest.buildingBlocked(entrance.x, entrance.z, .45) : null,
      stoneSamples: (entrance?.stoneSamples || []).map(sample => ({ ...sample, blocked: window.__coastlineTest.buildingBlocked(sample.x, sample.z, .45) })),
      caveYaw: data?.coastlineCaveGLB?.rotation?.y ?? null,
    };
  });
  expect(result.prepared, result.formationError || ('Cave preparation stopped at ' + result.stage)).toBe(true);
  expect(result.formationError).toBeNull();
  expect(result.entrance).not.toBeNull();
  expect(result.entranceBlocked).toBe(false);
  expect(result.entrance.clearWidth).toBeGreaterThanOrEqual(1.9);
  expect(result.stoneSamples.some(sample => sample.blocked)).toBe(true);
  expect(result.caveYaw !== null && Math.abs(Math.abs(result.caveYaw) - Math.PI) < 0.001).toBe(true);
});

test('replacement: cave asset failure never leaves invisible cave collision blockers', async ({ page }) => {
  await page.route('**/assets/3_evil_rock_mountains_with_cave_stylized.glb', route => route.abort());
  await openGame(page, 'replacement-cave-asset-failure');
  await page.evaluate(async () => { await window.__coastlineTransitionTest.transition('city-to-island'); await window.__coastlineTransitionTest.transition('island-to-waterfront'); window.__coastlineTest.setWalkPosition(518.4, 542.5, Math.PI); });
  await page.waitForFunction(() => Boolean(window.__coastlineRegionRoot?.userData?.coastlineCaveFormationError), null, { timeout: 30000 });
  const state = await page.evaluate(() => ({
    error: window.__coastlineRegionRoot.userData.coastlineCaveFormationError,
    collisionReady: Boolean(window.__coastlineRegionRoot.userData.coastlineCaveCollisionReady),
    surfaceSegments: window.__coastlineRegionRoot?.userData?.coastlineCaveSurfaceCollision?.segmentCount || 0,
    entranceUse: window.__coastlineElectricLemonade.canUse(),
  }));
  expect(state.error).toBeTruthy();
  expect(state.collisionReady).toBe(false);
  expect(state.surfaceSegments).toBe(0);
  expect(state.entranceUse).toBe(false);
});

test('replacement: all three mesh-derived cave doorways have independent CTM return routes and walkable labyrinth spawns', async ({ page }) => {
  await openGame(page, 'replacement-three-caves');
  await page.evaluate(async () => { await window.__coastlineTransitionTest.transition('city-to-island'); await window.__coastlineTransitionTest.transition('island-to-waterfront'); });
  await page.waitForFunction(() => window.__coastlineRegionRoot?.userData?.coastlineCaveFormationPrepared === true || Boolean(window.__coastlineRegionRoot?.userData?.coastlineCaveFormationError), null, { timeout: 30000 });
  const exterior = await page.evaluate(() => {
    const data = window.__coastlineRegionRoot?.userData, entrances = data?.coastlineCaveEntrances || [];
    return {
      prepared: data?.coastlineCaveFormationPrepared === true,
      error: data?.coastlineCaveFormationError || null,
      stage: data?.coastlineCaveFormationStage || null,
      entrances: entrances.map(entrance => ({
        ...entrance,
        blocked: window.__coastlineTest.buildingBlocked(entrance.x, entrance.z, .45),
        stoneBlocked: (entrance.stoneSamples || []).some(sample => window.__coastlineTest.buildingBlocked(sample.x, sample.z, .45)),
      })),
      mountainMeshCount: data?.coastlineCaveMountainMeshCount,
      collisionSegments: data?.coastlineCaveSurfaceCollision?.segmentCount || 0,
      yaw: data?.coastlineCaveGLB?.rotation?.y ?? null,
    };
  });
  expect(exterior.prepared, exterior.error || ('Cave preparation stopped at ' + exterior.stage)).toBe(true);
  expect(exterior.error).toBeNull();
  expect(exterior.entrances.map(item => item.id)).toEqual(['left', 'center', 'right']);
  expect(exterior.mountainMeshCount).toBe(3);
  expect(exterior.collisionSegments).toBeGreaterThan(20);
  expect(Math.abs(Math.abs(exterior.yaw) - Math.PI)).toBeLessThan(0.001);
  for (const entrance of exterior.entrances) {
    expect(entrance.blocked, entrance.id + ' doorway must be collision-clear').toBe(false);
    expect(entrance.clearWidth, entrance.id + ' doorway must fit the player').toBeGreaterThanOrEqual(1.9);
    expect(entrance.stoneBlocked, entrance.id + ' must retain collision on adjacent visible stone').toBe(true);
  }
  const interiorSpawns = { left: { x: 508.1, z: 545 }, right: { x: 530.7, z: 545 } };
  for (const entrance of exterior.entrances.filter(item => item.id !== 'center')) {
    await page.evaluate(async ({ x, z }) => {
      window.__coastlineTest.setWalkPosition(x, z, Math.PI);
      await window.__coastlineElectricLemonade.interact();
    }, entrance);
    await expect.poll(() => page.evaluate(() => window.__coastlineTransitionTest.status().activeWorldId), { timeout: 8000 }).toBe('electric-lemonade-dungeon');
    const spawn = interiorSpawns[entrance.id];
    const inside = await page.evaluate(() => {
      const player = window.__coastlineTransitionTest.playerState(), root = window.__coastlineActiveWorldRoot;
      return {
        player,
        activeEntrance: window.__coastlineActiveCaveEntranceId,
        labyrinths: root?.userData?.coastlineCaveLabyrinths || null,
        walkableAreaCount: root?.userData?.coastlineDungeonWalkableAreas?.length || 0,
        spawnBlocked: window.__coastlineTest.buildingBlocked(player.position.x, player.position.z, .45),
        bootsVisible: root?.getObjectByName('electric-dungeon-rocket-boots-pickup')?.visible === true,
        routeEndBlocked: window.__coastlineTest.buildingBlocked(window.__coastlineActiveCaveEntranceId === 'left' ? 507 : 531, 665, .45),
      };
    });
    expect(inside.player.mode).toBe('walk');
    expect(inside.activeEntrance).toBe(entrance.id);
    expect(Math.abs(inside.player.position.x - spawn.x)).toBeLessThan(0.1);
    expect(Math.abs(inside.player.position.z - spawn.z)).toBeLessThan(0.1);
    expect(inside.spawnBlocked).toBe(false);
    expect(inside.bootsVisible).toBe(false);
    expect(inside.labyrinths?.['left-labyrinth']?.routeLength).toBeGreaterThanOrEqual(120);
    expect(inside.labyrinths?.['right-labyrinth']?.routeLength).toBeGreaterThanOrEqual(120);
    expect(inside.walkableAreaCount).toBeGreaterThan(10);
    expect(inside.routeEndBlocked).toBe(false);
    const exit = await page.evaluate(() => window.__coastlineElectricLemonade.exitPoint());
    await page.evaluate(async ({ x, z }) => {
      window.__coastlineTest.setWalkPosition(x, z, 0);
      await window.__coastlineElectricLemonade.interact();
    }, exit);
    await expect.poll(() => page.evaluate(() => window.__coastlineTransitionTest.status().activeWorldId), { timeout: 8000 }).toBe('waterfront');
    const outside = await page.evaluate(() => {
      const player = window.__coastlineTransitionTest.playerState();
      const entrance = window.__coastlineElectricLemonade.entrances().find(item => item.id === window.__coastlineActiveCaveEntranceId);
      const root = window.__coastlineRegionRoot;
      return {
        player, entrance,
        formationCount: root?.children?.filter(child => child.name === 'coastline-waterfront-three-cave-formation').length || 0,
        collisionSegments: root?.userData?.coastlineCaveSurfaceCollision?.segmentCount || 0,
      };
    });
    expect(Math.abs(outside.player.position.x - outside.entrance.x)).toBeLessThan(0.1);
    expect(Math.abs(outside.player.position.z - (outside.entrance.z - 2.5))).toBeLessThan(0.1);
    expect(outside.formationCount).toBe(1);
    expect(outside.collisionSegments).toBeGreaterThan(20);
  }
});

test('replacement: center cave threshold invokes the Electric Lemonade CTM and returns coherently', async ({ page }) => {
  await openGame(page, 'replacement-ctm');
  await page.evaluate(async () => { await window.__coastlineTransitionTest.transition('city-to-island'); await window.__coastlineTransitionTest.transition('island-to-waterfront'); });
  await page.waitForFunction(() => { const data = window.__coastlineRegionRoot?.userData; return data?.coastlineCaveFormationPrepared === true || Boolean(data?.coastlineCaveFormationError); }, null, { timeout: 30000 });
  const readiness = await page.evaluate(() => ({ prepared: window.__coastlineRegionRoot?.userData?.coastlineCaveFormationPrepared === true, error: window.__coastlineRegionRoot?.userData?.coastlineCaveFormationError || null, stage: window.__coastlineRegionRoot?.userData?.coastlineCaveFormationStage || null }));
  expect(readiness.prepared, readiness.error || ('Cave preparation stopped at ' + readiness.stage)).toBe(true);
  await page.evaluate(async () => {
    const entrance = window.__coastlineElectricLemonade.entrances().find(item => item.id === 'center');
    window.__coastlineTest.setWalkPosition(entrance.x, entrance.z, Math.PI);
    await window.__coastlineElectricLemonade.interact();
  });
  await expect.poll(() => page.evaluate(() => window.__coastlineTransitionTest.status().activeWorldId), { timeout: 8000 }).toBe('electric-lemonade-dungeon');
  const inside = await page.evaluate(() => {
    const player = window.__coastlineTransitionTest.playerState();
    return { player, spawnBlocked: window.__coastlineTest.buildingBlocked(player.position.x, player.position.z, .45) };
  });
  expect(inside.player.mode).toBe('walk');
  expect(Math.abs(inside.player.position.x - 518.4)).toBeLessThan(0.1);
  expect(Math.abs(inside.player.position.z - 545)).toBeLessThan(0.1);
  expect(inside.spawnBlocked).toBe(false);
  const exit = await page.evaluate(() => window.__coastlineElectricLemonade.exitPoint());
  await page.evaluate(async ({ x, z }) => { window.__coastlineTest.setWalkPosition(x, z, 0); await window.__coastlineElectricLemonade.interact(); }, exit);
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

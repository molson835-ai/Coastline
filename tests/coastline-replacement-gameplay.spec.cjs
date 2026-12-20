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

test('replacement: measured cave doorways and inward corridors are clear in the GLB collision index', async ({ page }) => {
  await openGame(page, 'replacement-cave');
  await page.evaluate(async () => { await window.__coastlineTransitionTest.transition('city-to-island'); await window.__coastlineTransitionTest.transition('island-to-waterfront'); });
  await page.waitForFunction(() => {
    const data = window.__coastlineRegionRoot?.userData;
    return data?.coastlineCaveFormationPrepared === true || Boolean(data?.coastlineCaveFormationError);
  }, null, { timeout: 30000 });
  const result = await page.evaluate(() => {
    const data = window.__coastlineRegionRoot?.userData;
    const entrances = data?.coastlineCaveEntrances || [];
    const collision = data?.coastlineCaveSurfaceCollision;
    return {
      prepared: data?.coastlineCaveFormationPrepared === true,
      formationError: data?.coastlineCaveFormationError || null,
      entrances: entrances.map(entrance => ({
        ...entrance,
        thresholdBlocked: collision?.blocks(entrance.x, entrance.z, 0.45) ?? true,
        inwardBlocked: collision?.blocks(entrance.x, entrance.z + 3, 0.45) ?? true,
        returnBlocked: collision?.blocks(entrance.x, entrance.frontZ - 4.5, 0.45) ?? true,
      })),
    };
  });
  expect(result.prepared, `Waterfront cave preparation failed: ${result.formationError || 'no error recorded'}`).toBe(true);
  expect(result.formationError).toBeNull();
  expect(result.entrances.map(entrance => entrance.id)).toEqual(['left', 'center', 'right']);
  expect(result.entrances.every(entrance => !entrance.thresholdBlocked && !entrance.inwardBlocked && !entrance.returnBlocked)).toBe(true);
});

test('replacement: cave asset failure never leaves invisible cave collision blockers', async ({ page }) => {
  await page.route('**/assets/3_evil_rock_mountains_with_cave_stylized.glb', route => route.abort());
  await openGame(page, 'replacement-cave-asset-failure');
  await page.evaluate(async () => { await window.__coastlineTransitionTest.transition('city-to-island'); await window.__coastlineTransitionTest.transition('island-to-waterfront');  });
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

test('replacement: all three measured cave doorways have independent matching CTM return routes', async ({ page }) => {
  await openGame(page, 'replacement-three-caves');
  await page.evaluate(async () => { await window.__coastlineTransitionTest.transition('city-to-island'); await window.__coastlineTransitionTest.transition('island-to-waterfront'); });
  await page.waitForFunction(() => {
    const data = window.__coastlineRegionRoot?.userData;
    return data?.coastlineCaveFormationPrepared === true || Boolean(data?.coastlineCaveFormationError);
  }, null, { timeout: 30000 });
  const exterior = await page.evaluate(() => {
    const data = window.__coastlineRegionRoot?.userData;
    return {
      prepared: data?.coastlineCaveFormationPrepared === true,
      formationError: data?.coastlineCaveFormationError || null,
      entranceCount: data?.coastlineCaveEntranceCount,
      mountainMeshCount: data?.coastlineCaveMountainMeshCount,
      formation: Boolean(data?.coastlineCaveGLB),
      collisionReady: Boolean(data?.coastlineCaveCollisionReady),
      caveCollisionSegments: data?.coastlineCaveSurfaceCollision?.segmentCount || 0,
      entrances: data?.coastlineCaveEntrances || [],
    };
  });
  expect(exterior.prepared, `Waterfront cave preparation failed: ${exterior.formationError || 'no error recorded'}`).toBe(true);
  expect(exterior.formationError).toBeNull();
  expect(exterior.entranceCount).toBe(3);
  expect(exterior.mountainMeshCount).toBe(3);
  expect(exterior.formation).toBe(true);
  expect(exterior.collisionReady).toBe(true);
  expect(exterior.caveCollisionSegments).toBeGreaterThan(20);
  expect(exterior.entrances.map(entrance => entrance.id)).toEqual(['left', 'center', 'right']);

  for (const entrance of exterior.entrances) {
    await page.evaluate(async ({ x, z }) => {
      window.__coastlineTest.setWalkPosition(x, z, 0);
      window.__coastlineTest.refreshActionPrompt();
      await window.__coastlineElectricLemonade.interact();
    }, entrance);
    await expect.poll(() => page.evaluate(() => window.__coastlineTransitionTest.status().activeWorldId), { timeout: 8000 }).toBe('electric-lemonade-dungeon');
    const inside = await page.evaluate(({ id }) => {
      const key = id === 'center' ? 'center-electric-cavern' : id + '-labyrinth';
      const labyrinth = window.__coastlineActiveWorldRoot?.userData?.coastlineCaveLabyrinths?.[key];
      return {
        player: window.__coastlineTransitionTest.playerState(),
        labyrinth,
        walkableAreaCount: window.__coastlineActiveWorldRoot?.userData?.coastlineDungeonWalkableAreas?.length || 0,
        routeEndBlocked: !labyrinth?.end || window.__coastlineTest.buildingBlocked(labyrinth.end.x, labyrinth.end.z, .45),
        exitApproachBlocked: window.__coastlineTest.buildingBlocked(window.__coastlineElectricLemonade.state().activeCaveExit.x, window.__coastlineElectricLemonade.state().activeCaveExit.z, .45),
      };
    }, entrance);
    expect(inside.player.mode).toBe('walk');
    expect(inside.player.position.x).toBeCloseTo(entrance.x, 2);
    expect(inside.player.position.z).toBeCloseTo(entrance.z + 3, 2);
    expect(inside.walkableAreaCount).toBeGreaterThan(10);
    expect(inside.routeEndBlocked).toBe(false);
    expect(inside.exitApproachBlocked).toBe(false);
    if (entrance.id !== 'center') expect(inside.labyrinth.routeLength).toBeGreaterThanOrEqual(120);

    await page.evaluate(async ({ x, z }) => {
      window.__coastlineTest.setWalkPosition(x, z, Math.PI);
      window.__coastlineTest.refreshActionPrompt();
      await window.__coastlineElectricLemonade.interact();
    }, entrance);
    await expect.poll(() => page.evaluate(() => window.__coastlineTransitionTest.status().activeWorldId), { timeout: 8000 }).toBe('waterfront');
    const outside = await page.evaluate(() => {
      const player = window.__coastlineTransitionTest.playerState();
      return { player, blocked: window.__coastlineTest.buildingBlocked(player.position.x, player.position.z, .45) };
    });
    expect(outside.blocked, 'the Waterfront return CTM must land on a walkable approach').toBe(false);
    expect(outside.player.position.x).toBeCloseTo(entrance.x, 2);
    expect(outside.player.position.z).toBeCloseTo(entrance.frontZ - 4.5, 2);
    expect(outside.player.heading).toBeCloseTo(Math.PI, 2);
  }
});

test('replacement: the measured center cave threshold invokes and returns through its CTM', async ({ page }) => {
  await openGame(page, 'replacement-ctm');
  await page.evaluate(async () => { await window.__coastlineTransitionTest.transition('city-to-island'); await window.__coastlineTransitionTest.transition('island-to-waterfront'); });
  await page.waitForFunction(() => {
    const data = window.__coastlineRegionRoot?.userData;
    return data?.coastlineCaveFormationPrepared === true || Boolean(data?.coastlineCaveFormationError);
  }, null, { timeout: 30000 });
  const entrance = await page.evaluate(() => window.__coastlineRegionRoot.userData.coastlineCaveEntrances.find(item => item.id === 'center'));
  await page.evaluate(async ({ x, z }) => {
    window.__coastlineTest.setWalkPosition(x, z, 0);
    await window.__coastlineElectricLemonade.interact();
  }, entrance);
  await expect.poll(() => page.evaluate(() => window.__coastlineTransitionTest.status().activeWorldId), { timeout: 8000 }).toBe('electric-lemonade-dungeon');
  const inside = await page.evaluate(() => window.__coastlineTransitionTest.playerState());
  expect(inside.mode).toBe('walk');
  expect(inside.position.x).toBeCloseTo(entrance.x, 2);
  expect(inside.position.z).toBeCloseTo(entrance.z + 3, 2);
  await page.evaluate(async ({ x, z }) => {
    window.__coastlineTest.setWalkPosition(x, z, Math.PI);
    await window.__coastlineElectricLemonade.interact();
  }, entrance);
  await expect.poll(() => page.evaluate(() => window.__coastlineTransitionTest.status().activeWorldId), { timeout: 8000 }).toBe('waterfront');
  const outside = await page.evaluate(() => window.__coastlineTransitionTest.playerState());
  expect(outside.mode).toBe('walk');
  expect(outside.position.x).toBeCloseTo(entrance.x, 2);
  expect(outside.position.z).toBeCloseTo(entrance.frontZ - 4.5, 2);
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

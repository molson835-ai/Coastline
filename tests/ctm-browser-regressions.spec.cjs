const { test, expect } = require('@playwright/test');

async function openGame(page) {
  await page.goto('/game-v3.html?beta=ctm-browser-regression', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => Boolean(window.__coastlineTransitionTest), null, { timeout: 30000 });
  await page.evaluate(() => window.__coastlineTest.enterRideable('car'));
}

async function waitForCityHorse(page) {
  await page.waitForFunction(
    () => window.__coastlineTest?.wildlifeRoster?.().some(animal => animal.kind === 'horse' && animal.worldId === 'city'),
    null,
    { timeout: 30000 },
  );
}

async function dismountAndEnterHorse(page) {
  const horsePosition = await page.evaluate(() => {
    const test = window.__coastlineTest;
    const horse = test.wildlifeRoster().find(animal => animal.kind === 'horse' && animal.worldId === 'city');
    if (!horse) return null;
    test.setWalkPosition(horse.x, horse.z, 0);
    return { x: horse.x, z: horse.z };
  });
  if (!horsePosition) return false;
  // Let the 75 ms render-culling slice make the nearby horse visible before mounting.
  await page.waitForTimeout(180);
  return page.evaluate(() => window.__coastlineTest.enterRideable('horse') && window.__coastlinePlayer.vehicle?.kind === 'horse');
}

test('City-first startup keeps the active vehicle visible and movable after CTM activation', async ({ page }) => {
  await openGame(page);
  const city = await page.evaluate(() => window.__coastlineTransitionTest.playerState());
  expect(await page.evaluate(() => window.__coastlineTransitionTest.status().activeWorldId)).toBe('city');
  expect(await page.evaluate(() => window.__coastlineTransitionTest.collisionScope())).toBe(false);
  expect(await page.evaluate(() => window.__coastlineTransitionTest.activeVehicleVisible())).toBe(true);

  await page.evaluate(() => window.__coastlineTransitionTest.transition('city-to-island'));
  expect(await page.evaluate(() => window.__coastlineTransitionTest.status().activeWorldId)).toBe('island');
  expect(await page.evaluate(() => window.__coastlineTransitionTest.collisionScope())).toBe(true);

  await page.evaluate(() => {
    window.__coastlineTest.setVehiclePosition(500, 400, Math.PI);
    window.__coastlineTest.keyDown('w');
    window.__coastlineTest.advanceTestFrame(1 / 60, 20);
    window.__coastlineTest.keyUp('w');
  });

  const moved = await page.evaluate(() => window.__coastlineTransitionTest.playerState());
  expect(Math.hypot(moved.position.x - 500, moved.position.z - 400)).toBeGreaterThan(0.1);
  expect(moved.vehicleIndex).toBe(city.vehicleIndex);
});

test('City to Homey preserves a complete replacement vehicle hierarchy and material identity', async ({ page }) => {
  await openGame(page);
  const before = await page.evaluate(() => ({
    vehicleIndex: window.__coastlineTransitionTest.playerState().vehicleIndex,
    modelName: window.__coastlinePlayer?.vehicle?.rgsdevModelName,
  }));
  await page.evaluate(() => window.__coastlineTransitionTest.transition('city-to-island'));
  await page.waitForFunction(() => window.__coastlinePlayer?.vehicle?.g?.visible === true && window.__coastlineVehicleAssetSwapStatus?.ok === true);

  const after = await page.evaluate(() => {
    const vehicle = window.__coastlinePlayer.vehicle;
    const meshes = [];
    vehicle.g.traverse(node => { if (node.isMesh && node.visible !== false) meshes.push(node); });
    const groups = vehicle.materialRoles || {};
    return {
      vehicleIndex: window.__coastlineTransitionTest.playerState().vehicleIndex,
      modelName: vehicle.rgsdevModelName,
      meshCount: meshes.length,
      materialGroups: {
        body: groups.body?.length || 0,
        glass: groups.glass?.length || 0,
        wheels: groups.wheels?.length || 0,
      },
      neutralFallback: vehicle.g.userData?.coastlineNeutralFallback === true,
    };
  });

  expect(after.vehicleIndex).toBe(before.vehicleIndex);
  expect(after.modelName).toBe(before.modelName);
  expect(after.modelName).not.toBe('neutral-fallback');
  expect(after.meshCount).toBeGreaterThan(3);
  expect(after.materialGroups.body).toBeGreaterThan(0);
  expect(after.materialGroups.glass).toBeGreaterThan(0);
  expect(after.materialGroups.wheels).toBeGreaterThan(0);
  expect(after.neutralFallback).toBe(false);
});

test('the physical bridge end zones transition in both directions based on movement, not facing', async ({ page }) => {
  await openGame(page);
  const zones = await page.evaluate(() => window.__coastlineTransitionTest.bridgeZones());
  await page.evaluate(({ cityApproach }) => {
    const gateZ = cityApproach.z + 5;
    window.__coastlineTest.setVehiclePosition(0, gateZ + 3, 0);
    window.__coastlineTransitionTest.updatePrompt();
    window.__coastlineTest.setVehiclePosition(0, gateZ - 3, 0);
    window.__coastlineTransitionTest.updatePrompt();
  }, zones);
  await expect.poll(() => page.evaluate(() => window.__coastlineTransitionTest.status().activeWorldId), { timeout: 5000 }).toBe('island');
  await page.evaluate(({ islandApproach }) => {
    const gateZ = islandApproach.z - 5;
    window.__coastlineTest.setVehiclePosition(500, gateZ + 3, 0);
    window.__coastlineTransitionTest.updatePrompt();
    window.__coastlineTest.setVehiclePosition(500, gateZ - 3, 0);
    window.__coastlineTransitionTest.updatePrompt();
  }, zones);
  await expect.poll(() => page.evaluate(() => window.__coastlineTransitionTest.status().activeWorldId), { timeout: 5000 }).toBe('city');
  const state = await page.evaluate(() => window.__coastlineTransitionTest.playerState());
  expect(state.mode).toBe('vehicle');
  expect(state.vehicleIndex).toBeGreaterThanOrEqual(0);
});

test('Homey garage automatically transports on-foot players across its two-way threshold without a button', async ({ page }) => {
  await openGame(page);
  await page.evaluate(async () => {
    await window.__coastlineTransitionTest.transition('city-to-island');
    window.__coastlineTest.exitVehicle();
    window.__coastlineTest.setWalkPosition(483, 487, 0);
    window.__coastlineTransitionTest.updatePrompt();
    window.__coastlineTest.setWalkPosition(483, 490, 0);
    window.__coastlineTransitionTest.updatePrompt();
  });
  await expect.poll(() => page.evaluate(() => window.__coastlineTransitionTest.status().activeWorldId), { timeout: 5000 }).toBe('homey-garage');
  expect(await page.locator('#coastlineGarageEnter').isVisible()).toBe(false);
  const inside = await page.evaluate(() => window.__coastlineTransitionTest.playerState());
  expect(inside.mode).toBe('walk');
  await page.evaluate(() => {
    window.__coastlineTest.setWalkPosition(483, 489, Math.PI);
    window.__coastlineTransitionTest.updatePrompt();
    window.__coastlineTest.setWalkPosition(483, 487, Math.PI);
    window.__coastlineTransitionTest.updatePrompt();
  });
  await expect.poll(() => page.evaluate(() => window.__coastlineTransitionTest.status().activeWorldId), { timeout: 5000 }).toBe('island');
  expect(await page.locator('#coastlineGarageEnter').isVisible()).toBe(false);
});

test('Homey garage threshold automatically carries cars in both directions', async ({ page }) => {
  await openGame(page);
  await page.evaluate(async () => {
    await window.__coastlineTransitionTest.transition('city-to-island');
    // The game starts in a car. Cross inward while facing backward.
    window.__coastlineTest.setVehiclePosition(483, 487, Math.PI);
    window.__coastlineTransitionTest.updatePrompt();
    window.__coastlineTest.setVehiclePosition(483, 490, 0);
    window.__coastlineTransitionTest.updatePrompt();
  });
  await expect.poll(() => page.evaluate(() => window.__coastlineTransitionTest.status().activeWorldId), { timeout: 5000 }).toBe('homey-garage');
  await page.evaluate(() => {
    // Exit while facing forward; movement direction, not facing direction, owns the threshold.
    window.__coastlineTest.setVehiclePosition(483, 490, 0);
    window.__coastlineTransitionTest.updatePrompt();
    window.__coastlineTest.setVehiclePosition(483, 487, Math.PI);
    window.__coastlineTransitionTest.updatePrompt();
  });
  await expect.poll(() => page.evaluate(() => window.__coastlineTransitionTest.status().activeWorldId), { timeout: 5000 }).toBe('island');
});

test('mounted horse crosses the Homey garage threshold both ways without losing rider or Cherry', async ({ page }) => {
  await openGame(page);
  await waitForCityHorse(page);
  const mountedBefore = await dismountAndEnterHorse(page);
  expect(mountedBefore).toBe(true);
  await page.evaluate(async () => {
    await window.__coastlineTransitionTest.transition('city-to-island');
    const horse = window.__coastlinePlayer.vehicle;
    const moveHorse = (z, heading) => {
      horse.x = 483; horse.z = z; horse.heading = heading;
      horse.g.position.set(483, window.__coastlineTest.groundY(483, z), z);
      horse.g.rotation.y = heading;
      window.__coastlinePlayer.x = 483; window.__coastlinePlayer.z = z; window.__coastlinePlayer.heading = heading;
    };
    moveHorse(487, Math.PI);
    window.__coastlineTransitionTest.updatePrompt();
    moveHorse(490, 0);
    window.__coastlineTransitionTest.updatePrompt();
  });
  await expect.poll(() => page.evaluate(() => window.__coastlineTransitionTest.status().activeWorldId), { timeout: 5000 }).toBe('homey-garage');
  const mountedInside = await page.evaluate(() => {
    const horse = window.__coastlinePlayer.vehicle?.g;
    let attached = false;
    for (let node = window.__coastlineAvatar.parent; node; node = node.parent) if (node === horse) attached = true;
    return { mode: window.__coastlinePlayer.mode, kind: window.__coastlinePlayer.vehicle?.kind, attached, visible: horse?.visible, cherryAttached: window.__coastlineCherryTest.spriteAttached() };
  });
  expect(mountedInside).toEqual({ mode: 'vehicle', kind: 'horse', attached: true, visible: true, cherryAttached: true });
  await page.evaluate(() => {
    const horse = window.__coastlinePlayer.vehicle;
    horse.x = 483; horse.z = 490; horse.heading = Math.PI;
    horse.g.position.set(483, window.__coastlineTest.groundY(483, 490), 490);
    window.__coastlinePlayer.x = 483; window.__coastlinePlayer.z = 490; window.__coastlinePlayer.heading = Math.PI;
    window.__coastlineTransitionTest.updatePrompt();
    horse.x = 483; horse.z = 487; horse.heading = 0;
    horse.g.position.set(483, window.__coastlineTest.groundY(483, 487), 487);
    window.__coastlinePlayer.x = 483; window.__coastlinePlayer.z = 487; window.__coastlinePlayer.heading = 0;
    window.__coastlineTransitionTest.updatePrompt();
  });
  await expect.poll(() => page.evaluate(() => window.__coastlineTransitionTest.status().activeWorldId), { timeout: 5000 }).toBe('island');
  const mountedOutside = await page.evaluate(() => {
    const horse = window.__coastlinePlayer.vehicle?.g;
    let attached = false;
    for (let node = window.__coastlineAvatar.parent; node; node = node.parent) if (node === horse) attached = true;
    return { kind: window.__coastlinePlayer.vehicle?.kind, attached, visible: horse?.visible };
  });
  expect(mountedOutside).toEqual({ kind: 'horse', attached: true, visible: true });
});


test('unowned Electric Lemonade aura stays invisible before and after mounting a horse', async ({ page }) => {
  await openGame(page);
  const before = await page.evaluate(() => window.__coastlineTest.electricLemonadeVisualState());
  expect(before.auraVisible).toBe(false);
  expect(before.playerLightIntensity).toBe(0);
  await waitForCityHorse(page);
  const entered = await dismountAndEnterHorse(page);
  const mounted = await page.evaluate(() => ({ kind: window.__coastlinePlayer.vehicle?.kind, visual: window.__coastlineTest.electricLemonadeVisualState() }));
  mounted.entered = entered;
  expect(mounted.entered).toBe(true);
  expect(mounted.kind).toBe('horse');
  expect(mounted.visual.auraVisible).toBe(false);
  expect(mounted.visual.playerLightIntensity).toBe(0);
});

test('mounted player remains attached to the horse saddle when City-to-Homey moves world roots', async ({ page }) => {
  await openGame(page);
  await waitForCityHorse(page);
  const enteredHorse = await dismountAndEnterHorse(page);
  expect(enteredHorse).toBe(true);
  await page.evaluate(() => {
    const hiddenHelper = new window.__coastlinePlayer.vehicle.g.constructor();
    hiddenHelper.name = 'coastline-hidden-helper-regression';
    hiddenHelper.visible = false;
    window.__coastlinePlayer.vehicle.g.add(hiddenHelper);
  });
  await expect.poll(() => page.evaluate(() => window.__coastlinePlayer?.vehicle?.isMount === true), { timeout: 10000 }).toBe(true);
  await page.evaluate(() => window.__coastlineTransitionTest.transition('city-to-island'));
  const before = await page.evaluate(() => {
    const horse = window.__coastlinePlayer.vehicle.g;
    let attached = false;
    for (let node = window.__coastlineAvatar.parent; node; node = node.parent) if (node === horse) attached = true;
    return { attached, visible: window.__coastlineAvatar.visible, cherryParent: window.__coastlineCherryTest.spriteAttached() };
  });
  expect(before.attached).toBe(true);
  await page.evaluate(() => window.__coastlineTransitionTest.transition('island-to-city'));
  const after = await page.evaluate(() => {
    const horse = window.__coastlinePlayer.vehicle.g;
    let attached = false;
    for (let node = window.__coastlineAvatar.parent; node; node = node.parent) if (node === horse) attached = true;
    return { attached, visible: window.__coastlineAvatar.visible, cherryParent: window.__coastlineCherryTest.spriteAttached(), horseVisible: horse.visible, hiddenHelperPreserved: horse.getObjectByName('coastline-hidden-helper-regression')?.visible === false };
  });
  expect(after.attached).toBe(true);
  expect(after.visible).toBe(true);
  expect(after.cherryParent).toBe(true);
  expect(after.horseVisible).toBe(true);
  expect(after.hiddenHelperPreserved).toBe(true);
});

test('Homey garage includes an overhead roll-up door and an on-foot house doorway', async ({ page }) => {
  await openGame(page);
  await page.waitForFunction(() => window.__coastlineVehicleAssetSwapStatus?.ok === true, null, { timeout: 45000 });
  await page.evaluate(async () => {
    await window.__coastlineTransitionTest.transition('city-to-island');
    await window.__coastlineTransitionTest.transition('island-to-homey-garage');
  });
  const garage = await page.evaluate(() => window.__coastlineTransitionTest.garageState());
  expect(garage.garageDoorSlatCount).toBeGreaterThanOrEqual(12);
  expect(garage.houseDoorPresent).toBe(true);
  expect(garage.root.meshes).toBeGreaterThan(50);
});

test('walking through the house doorway instantly streams the detailed home interior and back', async ({ page }) => {
  await openGame(page);
  await page.waitForFunction(() => window.__coastlineVehicleAssetSwapStatus?.ok === true, null, { timeout: 45000 });
  const entry = await page.evaluate(async () => {
    await window.__coastlineTransitionTest.transition('city-to-island');
    await window.__coastlineTransitionTest.transition('island-to-homey-garage');
    const index = window.__coastlineTransitionTest.garageState().vehicleIndex;
    // A vehicle crossing the house threshold must not transition.
    window.__coastlineTest.setVehiclePosition(483, 515, 0);
    window.__coastlineTransitionTest.updatePrompt();
    window.__coastlineTest.setVehiclePosition(483, 516, 0);
    window.__coastlineTransitionTest.updatePrompt();
    const vehicleWorld = window.__coastlineTransitionTest.status().activeWorldId;
    // The same crossing on foot must transition immediately.
    window.__coastlineTest.setWalkPosition(483, 515, 0);
    window.__coastlineTransitionTest.updatePrompt();
    window.__coastlineTest.setWalkPosition(483, 516, 0);
    window.__coastlineTransitionTest.updatePrompt();
    return { index, vehicleWorld };
  });
  const parkedVehicleIndex = entry.index;
  expect(entry.vehicleWorld).toBe('homey-garage');
  await expect.poll(() => page.evaluate(() => window.__coastlineTransitionTest.status().activeWorldId), { timeout: 5000 }).toBe('home-interior');
  const inside = await page.evaluate(() => ({
    house: window.__coastlineTransitionTest.houseState(),
    player: window.__coastlineTransitionTest.playerState(),
  }));
  expect(inside.house.root.meshes).toBeGreaterThan(35);
  expect(inside.house.parkedVehicleHidden).toBe(true);
  expect(inside.player.mode).toBe('walk');
  expect(inside.player.position.z).toBeCloseTo(508.5, 1);
  await page.evaluate(() => {
    const before = window.__coastlineTransitionTest.playerState().position;
    window.__coastlineTest.keyDown('w');
    window.__coastlineTest.advanceTestFrame(1 / 60, 20);
    window.__coastlineTest.keyUp('w');
    window.__coastlineHouseMovementAfterEntry = {
      before,
      after: window.__coastlineTransitionTest.playerState().position,
    };
  });
  const movement = await page.evaluate(() => window.__coastlineHouseMovementAfterEntry);
  expect(Math.hypot(movement.after.x - movement.before.x, movement.after.z - movement.before.z), 'player must be able to walk immediately after entering the house').toBeGreaterThan(0.1);
  await page.evaluate(() => {
    window.__coastlineTest.setWalkPosition(483, 512.5, 0);
    window.__coastlineTransitionTest.updatePrompt();
    window.__coastlineTest.setWalkPosition(483, 513.5, 0);
    window.__coastlineTransitionTest.updatePrompt();
  });
  await expect.poll(() => page.evaluate(() => window.__coastlineTransitionTest.status().activeWorldId), { timeout: 5000 }).toBe('homey-garage');
  expect(await page.evaluate(() => window.__coastlineTransitionTest.playerState().mode)).toBe('walk');
  expect(await page.evaluate(() => window.__coastlineTransitionTest.garageState().vehicleIndex)).toBe(parkedVehicleIndex);
});

test('residential, waterfront, and port islands have developed detail and landscape boundaries', async ({ page }) => {
  await openGame(page);
  const details = await page.evaluate(async () => {
    const results = {};
    await window.__coastlineTransitionTest.transition('city-to-island');
    results.residential = window.__coastlineTransitionTest.islandDetailState().residential;
    await window.__coastlineTransitionTest.transition('island-to-waterfront');
    results.waterfront = window.__coastlineTransitionTest.islandDetailState().waterfront;
    await window.__coastlineTransitionTest.transition('waterfront-to-port');
    results.port = window.__coastlineTransitionTest.islandDetailState().port;
    return results;
  });
  for (const island of ['residential', 'waterfront', 'port']) {
    expect(details[island].meshes).toBeGreaterThan(25);
    expect(details[island].boundary).toBe(true);
    expect(details[island].lamps).toBe(true);
    expect(details[island].benches).toBeGreaterThanOrEqual(4);
  }
  const densities = await page.evaluate(() => window.__coastlineTransitionTest.worldDefinitions().filter(world => ['island','waterfront','port'].includes(world.id)).map(world => world.content.density));
  expect(densities.every(density => density === 'developed')).toBe(true);
});


test('regular procedural Homey house interior remains active and navigable', async ({ page }) => {
  await openGame(page);
  await page.evaluate(async () => {
    await window.__coastlineTransitionTest.transition('city-to-island');
    await window.__coastlineTransitionTest.transition('island-to-homey-garage');
    window.__coastlineTest.setWalkPosition(483, 515, 0);
    window.__coastlineTransitionTest.updatePrompt();
    window.__coastlineTest.setWalkPosition(483, 516, 0);
    window.__coastlineTransitionTest.updatePrompt();
  });
  await expect.poll(() => page.evaluate(() => window.__coastlineTransitionTest.status().activeWorldId), { timeout: 5000 }).toBe('home-interior');
  const result = await page.evaluate(() => {
    const house = window.__coastlineTransitionTest.houseState();
    const root = window.__coastlineTest.sceneRoot?.();
    return { house, hasProceduralFloor: Boolean(root?.getObjectByName?.('house-interior-floor')) };
  });
  expect(result.house.root.meshes).toBeGreaterThan(20);
  const movement = await page.evaluate(() => {
    window.__coastlineTest.setWalkPosition(483, 508.5, 0);
    const before = window.__coastlineTransitionTest.playerState().position;
    window.__coastlineTest.keyDown('w');
    window.__coastlineTest.advanceTestFrame(1 / 60, 20);
    window.__coastlineTest.keyUp('w');
    const after = window.__coastlineTransitionTest.playerState().position;
    return Math.hypot(after.x - before.x, after.z - before.z);
  });
  expect(movement, 'player must move inside the regular procedural house interior').toBeGreaterThan(0.1);
});



test('City boundary scenery, bridge grounding, and functional small Homey lamps stay coherent', async ({ page }) => {
  await openGame(page);
  const city = await page.evaluate(() => {
    const api = window.__coastlineTransitionTest;
    return {
      boundary: api.cityBoundaryState(),
      start: api.bridgeSurfaceY(0, -750),
      middle: api.bridgeSurfaceY(0, -800),
      end: api.bridgeSurfaceY(0, -850),
      edgeBlocked: window.__coastlineTest.buildingBlocked(820, 300, .5),
      bridgeCorridorClear: !window.__coastlineTest.buildingBlocked(0, -709, .5),
    };
  });
  expect(city.boundary.present).toBe(true);
  expect(city.boundary.rocks).toBe(true);
  expect(city.boundary.scrub).toBe(false, 'legacy square-edge scrub is intentionally removed');
  expect(city.boundary.clg).toBe(true, 'the CLG shoreline dressing replaces the legacy scrub course');
  expect(city.edgeBlocked).toBe(true);
  expect(city.bridgeCorridorClear).toBe(true);
  expect(city.start).not.toBeNull();
  expect(city.middle).toBeLessThan(city.start);
  expect(city.end).toBeCloseTo(city.start, 4);

  await page.evaluate(() => {
    window.__coastlineTest.setVehiclePosition(0, -800, 0);
    window.__coastlineTest.advanceTestFrame(1 / 60, 20);
  });
  const vehicleY = await page.evaluate(() => window.__coastlineTransitionTest.playerState().position.y);
  expect(vehicleY + 0.04).toBeCloseTo(city.middle, 2);

  await page.evaluate(() => window.__coastlineTransitionTest.transition('city-to-island'));
  const lampState = await page.evaluate(() => {
    const lamps = window.__coastlineHomeyDrivewayLights || [];
    if (lamps[0]) lamps[0].fall();
    return {
      count: lamps.length,
      names: lamps.map(lamp => lamp.group?.name || ''),
      fallenBeforeTransition: lamps.filter(lamp => lamp.fallen).length,
    };
  });
  expect(lampState.count).toBe(10);
  expect(lampState.names.every(name => name.startsWith('coastline-villa-path-light-'))).toBe(true);
  expect(lampState.fallenBeforeTransition).toBe(1);

  await page.evaluate(() => window.__coastlineTransitionTest.transition('island-to-homey-garage'));
  expect(await page.evaluate(() => window.__coastlineTransitionTest.drivewayLampState().fallen)).toBe(0);
});

test('Waterfront uses the approved GLB vendor, natural cave props, and automatic bridge transitions', async ({ page }) => {
  await openGame(page);
  await page.evaluate(async () => {
    await window.__coastlineTransitionTest.transition('city-to-island');
    await window.__coastlineTransitionTest.transition('island-to-waterfront');
  });
  await page.waitForFunction(() => Boolean(window.__coastlineWaterfrontVendorActor?.root), null, { timeout: 20000 });
  const state = await page.evaluate(() => {
    const root = window.__coastlineRegionRoot;
    return {
      activeWorld: window.__coastlineTransitionTest.status().activeWorldId,
      glbVendor: Boolean(root?.getObjectByName('coastline-waterfront-lemonade-vendor-glb')),
      caveMountain: Boolean(root?.getObjectByName('coastline-waterfront-cave-mountain-shell')),
      caveEntranceArch: Boolean(root?.getObjectByName('coastline-waterfront-cave-entrance-arch')),
      caveDarkOpening: Boolean(root?.getObjectByName('coastline-electric-lemonade-cave-dark-opening')),
      approachPath: Boolean(root?.getObjectByName('coastline-waterfront-cave-approach-path')),
      lemonadeCounter: Boolean(root?.getObjectByName('coastline-waterfront-lemonade-counter')),
      priceSign: Boolean(root?.getObjectByName('coastline-waterfront-lemonade-price-sign')),
      groundY: root?.userData?.coastlineGroundY,
      bridgePromptVisible: window.__coastlineTransitionTest.bridgePromptVisible(),
    };
  });
  expect(state.activeWorld).toBe('waterfront');
  expect(state.glbVendor).toBe(true);
  expect(state.caveMountain).toBe(true);
  expect(state.caveEntranceArch).toBe(true);
  expect(state.caveDarkOpening).toBe(true);
  expect(state.approachPath).toBe(true);
  expect(state.lemonadeCounter).toBe(true);
  expect(state.priceSign).toBe(true);
  expect(Number.isFinite(state.groundY)).toBe(true);
  expect(state.bridgePromptVisible).toBe(false);
});


test('walking across the physical bridge automatically hands off through CTM without a prompt', async ({ page }) => {
  await openGame(page);
  await page.evaluate(() => window.__coastlineTransitionTest.transition('city-to-island'));
  await page.evaluate(() => {
    const api = window.__coastlineTest;
    const ctm = window.__coastlineTransitionTest;
    api.setWalkPosition(500, 293, Math.PI);
    ctm.updatePrompt();
    api.setWalkPosition(500, 287, Math.PI);
    ctm.updatePrompt();
  });
  await page.evaluate(() => window.__coastlineTransitionTest.flushAutoTransition());
  const transitionDiagnostics = await page.evaluate(() => ({ trigger: window.__coastlineTransitionTest.autoTriggerState(), status: window.__coastlineTransitionTest.status(), player: window.__coastlineTransitionTest.playerState() }));
  await expect.poll(() => page.evaluate(() => window.__coastlineTransitionTest.status().activeWorldId), { timeout: 5000 }).toBe('city', JSON.stringify(transitionDiagnostics));
  expect(await page.evaluate(() => window.__coastlineTransitionTest.bridgePromptVisible())).toBe(false);
});


test('outdoor island cars can be entered/exited and remain available across CTM transitions', async ({ page }) => {
  await openGame(page);
  await page.waitForFunction(() => window.__coastlineVehicleAssetSwapStatus?.ok === true, null, { timeout: 30000 });
  await page.evaluate(() => window.__coastlineTransitionTest.transition('city-to-island'));
  await page.waitForFunction(() => window.__coastlineTransitionTest.activeWorldFleet().length >= 2, null, { timeout: 30000 });
  const fleet = await page.evaluate(() => window.__coastlineTransitionTest.activeWorldFleet());
  expect(fleet.length).toBeGreaterThanOrEqual(2);
  expect(fleet.every(car => car.visible && car.drivable && !car.occupied)).toBe(true);
  const entering = await page.evaluate(() => {
    const entry = window.__coastlineTransitionTest.activeWorldFleet()[0];
    const car = window.__coastlineVehicleRegistry.find(vehicle => vehicle.homeyFleetId === entry.id);
    if (!car) return null;
    window.__coastlineTest.setWalkPosition(car.x, car.z + 4, Math.PI);
    window.__coastlineTest.refreshActionPrompt();
    return {
      nearest: window.__coastlineTest.nearestVehicleState(),
      useVisible: window.__coastlineTest.actionButtonVisible(),
      entryId: entry.id,
      carIndex: window.__coastlineVehicleRegistry.indexOf(car)
    };
  });
  expect(entering).not.toBeNull();
  expect(entering.nearest?.parentMatches).toBe(true);
  expect(entering.nearest?.fleetId).toBe(entering.entryId);
  expect(entering.nearest?.distance).toBeLessThan(6);
  expect(entering.useVisible).toBe(true);
  await page.locator('#actionButton').click();
  const enteredState = await page.evaluate(() => window.__coastlineTransitionTest.playerState());
  expect(enteredState.mode).toBe('vehicle');
  expect(enteredState.vehicleIndex).toBe(entering.carIndex);
  await page.evaluate(() => window.__coastlineTest.exitVehicle());
  expect(await page.evaluate(() => window.__coastlineTransitionTest.playerState().mode)).toBe('walk');
  for (const transition of ['island-to-waterfront', 'waterfront-to-port']) {
    await page.evaluate(id => window.__coastlineTransitionTest.transition(id), transition);
    await page.waitForFunction(() => window.__coastlineTransitionTest.activeWorldFleet().length >= 2, null, { timeout: 30000 });
    expect(await page.evaluate(() => window.__coastlineTransitionTest.activeWorldFleet().every(car => car.visible && car.drivable))).toBe(true);
  }
});

test('wardrobe edits apply to the loaded character and Homey threshold headings face away from each CTM', async ({ page }) => {
  await openGame(page);
  await page.waitForFunction(() => window.__coastlineCharacterAssetSwapStatus?.ok === true, null, { timeout: 30000 });
  await page.evaluate(() => window.__coastlineTest.setVehiclePosition(500, 400, Math.PI));
  await page.evaluate(() => window.__coastlineTransitionTest.transition('city-to-island'));
  await page.evaluate(() => window.__coastlineTransitionTest.transition('island-to-homey-garage'));
  await page.evaluate(() => window.__coastlineTest.setWalkPosition(483, 500, Math.PI));
  await page.evaluate(() => window.__coastlineTransitionTest.transition('homey-garage-to-house'));
  await page.waitForFunction(() => Boolean(window.__coastlineHomeWardrobe && window.__coastlineAvatar?.userData?.cozyActor), null, { timeout: 30000 });
  const appearance = await page.evaluate(() => {
    window.__coastlineHomeWardrobe.apply({
      topColor: '#9c3f42', bottomColor: '#263f68', hairColor: '#874d2d',
      hairStyle: 'spiky', bodyShape: 'slim', presentation: 'feminine',
      accessories: { hat: false, backpack: false }
    });
    const materials = [];
    window.__coastlineAvatar.traverse(node => {
      if (!node.isMesh) return;
      for (const material of (Array.isArray(node.material) ? node.material : [node.material])) {
        if (['top_primary', 'bottom_primary', 'hair'].includes(String(material?.name || ''))) {
          materials.push({ name: material.name, color: material.color?.getHexString?.() });
        }
      }
    });
    return {
      applied: window.__coastlinePlayer.coastlineClothingAppliedMaterialCount,
      hairOverlay: Boolean(window.__coastlineAvatar.userData.cozyActor.root.getObjectByName('coastline-wardrobe-hair-overlay')),
      materials
    };
  });
  expect(appearance.applied).toBeGreaterThan(0);
  expect(appearance.hairOverlay).toBe(true);
  expect(appearance.materials.some(item => item.name === 'top_primary' && item.color === '9c3f42')).toBe(true);
  expect((await page.evaluate(() => window.__coastlineTransitionTest.playerState())).heading).toBeCloseTo(Math.PI, 3);
  await page.evaluate(() => window.__coastlineTransitionTest.transition('home-to-homey-garage'));
  expect((await page.evaluate(() => window.__coastlineTransitionTest.playerState())).heading).toBeCloseTo(0, 3);
});


test('the bedroom doorway-to-closet walking corridor has no furniture collider across it', async ({ page }) => {
  await openGame(page);
  // Keep the player parked in the garage while validating the separate house-interior corridor.
  await page.evaluate(() => window.__coastlineTest.setVehiclePosition(500, 400, Math.PI));
  await page.evaluate(() => window.__coastlineTransitionTest.transition('city-to-island'));
  await page.evaluate(() => window.__coastlineTransitionTest.transition('island-to-homey-garage'));
  await page.evaluate(() => window.__coastlineTest.setWalkPosition(483, 500, Math.PI));
  await page.evaluate(() => window.__coastlineTransitionTest.transition('homey-garage-to-house'));
  const probes = await page.evaluate(() => [
    [487.2, 496.5], [487.2, 495.5], [487.6, 494.5], [487.9, 493.8]
  ].map(([x,z]) => ({ x, z, blocked: window.__coastlineTest.buildingBlocked(x,z,.55) })));
  expect(probes.every(point => !point.blocked), JSON.stringify(probes)).toBe(true);
});


test('the active driving runtime preserves left/right keyboard and touch inputs', async ({ page }) => {
  await openGame(page);
  await page.waitForFunction(() => Boolean(window.__coastlineTest?.steeringKeyState), null, { timeout: 30000 });

  // Assert the real runtime mode. Do not fake the HUD text or invert A/D in the test:
  // the game maps A/left to keys.a and D/right to keys.d, then vehicle physics
  // determines the steering direction from those logical inputs.
  const initial = await page.evaluate(() => window.__coastlineTest.steeringKeyState());
  expect(initial.mode).toBe('vehicle');

  const keyboardA = await page.evaluate(() => {
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'a', bubbles: true, cancelable: true }));
    const state = window.__coastlineTest.steeringKeyState();
    window.dispatchEvent(new KeyboardEvent('keyup', { key: 'a', bubbles: true, cancelable: true }));
    return state;
  });
  expect(keyboardA.a, 'A/left should set only the logical left input').toBe(true);
  expect(keyboardA.d, 'A/left must not be remapped to right').toBe(false);
  expect(keyboardA.mode).toBe('vehicle');

  const keyboardD = await page.evaluate(() => {
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'd', bubbles: true, cancelable: true }));
    const state = window.__coastlineTest.steeringKeyState();
    window.dispatchEvent(new KeyboardEvent('keyup', { key: 'd', bubbles: true, cancelable: true }));
    return state;
  });
  expect(keyboardD.d, 'D/right should set only the logical right input').toBe(true);
  expect(keyboardD.a, 'D/right must not be remapped to left').toBe(false);
  expect(keyboardD.mode).toBe('vehicle');

  const touchA = await page.evaluate(() => {
    const button = document.querySelector('[data-k="a"]');
    if (!button) return { missing: true };
    button.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, pointerId: 77, pointerType: 'touch' }));
    const state = window.__coastlineTest.steeringKeyState();
    button.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, cancelable: true, pointerId: 77, pointerType: 'touch' }));
    return state;
  });
  expect(touchA.missing).not.toBe(true);
  expect(touchA.a, 'left touch control should set only logical left').toBe(true);
  expect(touchA.d, 'left touch control must not be remapped to right').toBe(false);
  expect(touchA.mode).toBe('vehicle');

  const touchD = await page.evaluate(() => {
    const button = document.querySelector('[data-k="d"]');
    if (!button) return { missing: true };
    button.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, pointerId: 78, pointerType: 'touch' }));
    const state = window.__coastlineTest.steeringKeyState();
    button.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, cancelable: true, pointerId: 78, pointerType: 'touch' }));
    return state;
  });
  expect(touchD.missing).not.toBe(true);
  expect(touchD.d, 'right touch control should set only logical right').toBe(true);
  expect(touchD.a, 'right touch control must not be remapped to left').toBe(false);
  expect(touchD.mode).toBe('vehicle');
});


test('Homey CTM destination headings persist through walking frames and vehicle handoff', async ({ page }) => {
  await openGame(page);
  await page.evaluate(async () => {
    const ctm=window.__coastlineTransitionTest,test=window.__coastlineTest;
    await ctm.transition('city-to-island');
    await ctm.transition('island-to-homey-garage');
    const garageArrival=ctm.playerState();
    if(garageArrival.heading!==0)throw new Error('Garage arrival must face away from the outside doorway');
    test.setWalkPosition(483,515,0);ctm.updatePrompt();
    test.setWalkPosition(483,516,0);ctm.updatePrompt();
  });
  await expect.poll(()=>page.evaluate(()=>window.__coastlineTransitionTest.status().activeWorldId),{timeout:8000}).toBe('home-interior');
  await page.evaluate(()=>window.__coastlineTest.advanceTestFrame(1/60,2));
  const inside=await page.evaluate(()=>({state:window.__coastlineTest.state(),facing:window.__coastlineTest.avatarVisualFacing()}));
  expect(inside.state.heading).toBeCloseTo(Math.PI,1);
  expect(inside.facing.parentHeading).toBeCloseTo(Math.PI,1);
  await page.evaluate(()=>{
    const ctm=window.__coastlineTransitionTest,test=window.__coastlineTest;
    test.setWalkPosition(483,512.5,0);ctm.updatePrompt();
    test.setWalkPosition(483,513.5,0);ctm.updatePrompt();
  });
  await expect.poll(()=>page.evaluate(()=>window.__coastlineTransitionTest.status().activeWorldId),{timeout:8000}).toBe('homey-garage');
  await page.evaluate(async ()=>{
    const ctm=window.__coastlineTransitionTest,test=window.__coastlineTest;
    test.enterVehicle(ctm.garageVehicleRef());
    await ctm.transition('homey-garage-to-island');
  });
  await expect.poll(()=>page.evaluate(()=>window.__coastlineTransitionTest.status().activeWorldId),{timeout:8000}).toBe('island');
  const outside=await page.evaluate(()=>window.__coastlineTransitionTest.playerState());
  expect(outside.heading).toBeCloseTo(Math.PI,1);
  expect(outside.position.z).toBeCloseTo(484,1);
});


test('city pruning keeps a compact functional district and removes dynamic weather', async ({ page }) => {
  await openGame(page);
  await page.evaluate(() => window.__coastlineTest.setWalkPosition(0, 0, 0));
  await page.waitForFunction(() => window.__coastlineTest.buildingState().renderVisible === 14, null, { timeout: 10000 });
  const state = await page.evaluate(() => ({
    environment: window.__coastlineTest.environmentState(),
    graphics: window.__coastlineTest.graphicsState(),
    roads: window.__coastlineTest.roadBoundaryState(),
    performance: window.__coastlineTest.worldPerformanceState(),
    lampRendering: window.__coastlineTest.lampInstancingState(),
    renderMetrics: window.__coastlineTest.performanceSnapshot(),
    buildings: window.__coastlineTest.buildingState(),
    buildingRoster: window.__coastlineTest.buildingRoster(),
    buildingNames: window.__coastlineTest.buildingRoster().map(building => building.name),
    garageBuildings: window.__coastlineTest.buildingRoster().filter(building => ['Auto Works', 'Westside Customs', 'Coastal Performance'].includes(building.name)).map(building => building.name),
    pedestrians: window.__coastlineTest.pedestrianRoster(),
    vehicles: window.__coastlineTest.vehicleRoster(),
    rideables: window.__coastlineTest.rideableState(),
    traffic: window.__coastlineTest.trafficState(),
    rowhomes: window.__coastlineTest.rowhomeState(),
  }));
  console.log('CITY_RENDER_METRICS', JSON.stringify({ drawCalls: state.renderMetrics.drawCalls, passes: state.renderMetrics.renderPassMetrics, culling: state.renderMetrics.renderCulling, entities: state.renderMetrics.entities }));
  expect(state.environment.weather).toBe('clear');
  expect(state.environment.weatherInterval).toBe(Infinity);
  expect(state.environment.rainParticleCount).toBe(0);
  expect(state.graphics.skyVisible).toBe(true);
  expect(state.graphics.skyClouds).toBe(true);
  expect(state.graphics.cloudContrast).toBeGreaterThan(0.23);
  expect(state.roads.gridRoadCoordinates).toEqual([-240, -120, 0, 120, 240]);
  expect(state.roads.roadHalfLength).toBe(240);
  expect(state.roads.markingHalfLength).toBe(222);
  expect(state.roads.roadPurposes).toHaveLength(10);
  expect(state.roads.bridgeApproach).toMatchObject({ kind: 'bridge-approach', start: -750, end: -240, destinations: ['Residential Island'] });
  expect(state.roads.roadPurposes.every(route => Math.abs(route.start) === 240 && Math.abs(route.end) === 240)).toBe(true);
  expect(state.roads.roadPurposes.every(route => route.purpose && route.destinations.length > 0)).toBe(true);
  expect(state.buildingNames.every(name => state.roads.roadPurposes.some(route => route.destinations.includes(name)))).toBe(true);
  expect(state.buildingRoster.every(building => Math.max(Math.abs(building.x), Math.abs(building.z)) <= 180)).toBe(true);
  expect(state.buildingRoster.every(building => Math.min(
    ...state.roads.gridRoadCoordinates.map(coordinate => Math.abs(coordinate - building.x)),
    ...state.roads.gridRoadCoordinates.map(coordinate => Math.abs(coordinate - building.z))
  ) <= 60)).toBe(true);
  expect(state.pedestrians.every(person => Math.max(Math.abs(person.homeX), Math.abs(person.homeZ)) <= 260)).toBe(true);
  expect(state.vehicles.filter(vehicle => vehicle.kind === 'car' && !vehicle.starter).every(vehicle => Math.max(Math.abs(vehicle.x), Math.abs(vehicle.z)) <= 260)).toBe(true);
  expect(state.vehicles.filter(vehicle => vehicle.starter)).toHaveLength(1);
  expect(state.rideables.every(vehicle => Math.max(Math.abs(vehicle.x), Math.abs(vehicle.z)) <= 260)).toBe(true);
  expect(state.traffic.length).toBeGreaterThan(0);
  expect(state.traffic.every(vehicle => vehicle.onRoad && Math.max(Math.abs(vehicle.x), Math.abs(vehicle.z)) <= 245)).toBe(true);
  expect(state.buildings.count).toBe(14);
  expect(state.buildings.renderVisible).toBe(14);
  expect(state.buildings.meshCount).toBeGreaterThan(100);
  expect(state.performance.buildingCount).toBe(14);
  expect(state.performance.rowhomeCount).toBe(0);
  expect(state.performance.roadSegmentCount).toBe(11);
  expect(state.performance.regionalRoadCount).toBe(1);
  expect(state.performance.roadNodeCount).toBe(25);
  expect(state.performance.parkingLotCount).toBe(2);
  expect(state.performance.streetLampCount).toBe(40);
  expect(state.lampRendering).toMatchObject({ count: 40, instanceCount: 40, renderMeshes: 2, damaged: 0 });
  const lampDamage = await page.evaluate(() => {
    const api = window.__coastlineTest;
    const result = api.damageLamp(0, 15);
    return { result, rendering: api.lampInstancingState(), damaged: api.damageState().damagedWorldObjects };
  });
  expect(lampDamage.result).toMatchObject({ kind: 'lamp', broken: false });
  expect(lampDamage.rendering).toMatchObject({ count: 40, instanceCount: 40, renderMeshes: 2, damaged: 1 });
  expect(lampDamage.damaged).toHaveLength(1);

  expect(state.performance.treeCount).toBeGreaterThan(60);
  expect(state.performance.treeCount).toBeLessThan(140);
  expect(state.performance.treeMeshCount).toBeLessThan(420);
  expect(state.performance.crosswalkMeshCount).toBe(2);
  expect(state.performance.parkingLotCount).toBe(2);
  expect(state.performance.rainParticleCount).toBe(0);
  expect(state.performance.drawCalls).toBeLessThan(1300);
  expect(state.performance.vehicleMeshCount).toBeLessThan(1000);
  expect(state.rowhomes.count).toBe(0);
  expect(state.buildingNames).toContain('Auto Works');
  expect(state.buildingNames).toContain('Westside Customs');
  expect(state.buildingNames).toContain('Coastal Performance');
  expect(state.buildingNames).toContain('CITY HALL');
  expect(state.buildingNames).toContain('MARINA MARKET');
  expect(state.buildingRoster.filter(building => building.purpose === 'residential').map(building => building.name).sort()).toEqual(['Bayview Cottage', 'Seabreeze Home']);
  expect(state.buildingNames).not.toContain('WHITE HORSE INN');
  expect(state.buildingNames).not.toContain('MORLATTON STONE HOUSE');
  expect(state.buildingRoster.every(building => typeof building.purpose === 'string' && building.purpose.length > 0)).toBe(true);
  expect(state.garageBuildings).toEqual(['Auto Works', 'Westside Customs', 'Coastal Performance']);
});


test('on-foot bridge crossings follow movement and preserve on-foot mode', async ({ page }) => {
  await openGame(page);
  await page.evaluate(async () => {
    const ctm = window.__coastlineTransitionTest;
    await ctm.transition('city-to-island');
    const gateZ = ctm.bridgeZones().islandApproach.z - 5;
    window.__coastlineTest.setWalkPosition(500, gateZ + 3, 0);
    ctm.updatePrompt();
    window.__coastlineTest.setWalkPosition(500, gateZ - 3, 0);
    ctm.updatePrompt();
  });
  const transitionDiagnostics = await page.evaluate(() => ({ trigger: window.__coastlineTransitionTest.autoTriggerState(), status: window.__coastlineTransitionTest.status(), player: window.__coastlineTransitionTest.playerState() }));
  await expect.poll(() => page.evaluate(() => window.__coastlineTransitionTest.status().activeWorldId), { timeout: 5000 }).toBe('city');
  const state = await page.evaluate(() => window.__coastlineTransitionTest.playerState());
  expect(state.mode, JSON.stringify(transitionDiagnostics)).toBe('walk');
  expect(state.vehicleIndex).toBe(-1);
});

test('mounted horse crosses the return bridge without dismounting or losing its rider', async ({ page }) => {
  await openGame(page);
  await waitForCityHorse(page);
  expect(await dismountAndEnterHorse(page)).toBe(true);
  await page.evaluate(async () => {
    const ctm = window.__coastlineTransitionTest;
    await ctm.transition('city-to-island');
    const horse = window.__coastlinePlayer.vehicle;
    const gateZ = ctm.bridgeZones().islandApproach.z - 5;
    const move = z => {
      horse.x = 500; horse.z = z;
      horse.g.position.set(500, window.__coastlineTest.groundY(500, z), z);
      window.__coastlinePlayer.x = 500; window.__coastlinePlayer.z = z;
    };
    move(gateZ + 3); ctm.updatePrompt();
    move(gateZ - 3); ctm.updatePrompt();
  });
  await expect.poll(() => page.evaluate(() => window.__coastlineTransitionTest.status().activeWorldId), { timeout: 5000 }).toBe('city');
  const state = await page.evaluate(() => {
    const horse = window.__coastlinePlayer.vehicle?.g;
    let attached = false;
    for (let node = window.__coastlineAvatar.parent; node; node = node.parent) if (node === horse) attached = true;
    return { mode: window.__coastlinePlayer.mode, kind: window.__coastlinePlayer.vehicle?.kind, attached, visible: horse?.visible };
  });
  expect(state).toEqual({ mode: 'vehicle', kind: 'horse', attached: true, visible: true });
});

test('vehicle can be exited safely at the island-side bridge mouth', async ({ page }) => {
  await openGame(page);
  await page.evaluate(async () => {
    const ctm = window.__coastlineTransitionTest;
    await ctm.transition('city-to-island');
    const gateZ = ctm.bridgeZones().islandApproach.z - 5;
    window.__coastlineTest.setVehiclePosition(500, gateZ + 0.5, 0);
    window.__coastlineTest.exitVehicle();
    window.__coastlineTest.advanceTestFrame(1 / 60, 1);
  });
  const state = await page.evaluate(() => ({
    mode: window.__coastlineTransitionTest.playerState().mode,
    vehicleIndex: window.__coastlineTransitionTest.playerState().vehicleIndex,
    bridgeY: window.__coastlineTransitionTest.bridgeSurfaceY(window.__coastlinePlayer.x, window.__coastlinePlayer.z),
    playerY: window.__coastlinePlayer.y,
    x: window.__coastlinePlayer.x,
    z: window.__coastlinePlayer.z,
  }));
  expect(state.mode).toBe('walk');
  expect(state.vehicleIndex).toBe(-1);
  expect(state.bridgeY).not.toBeNull();
  expect(state.playerY).toBeCloseTo(state.bridgeY, 2);
  expect(Math.abs(state.x - 500)).toBeLessThan(2.1);
});


test('on-foot bridge return keeps the player on foot and never reattaches a stale vehicle', async ({ page }) => {
  await openGame(page);
  await page.evaluate(async () => {
    const api = window.__coastlineTransitionTest;
    const test = window.__coastlineTest;
    await api.transition('city-to-island');
    const gateZ = api.bridgeZones().islandApproach.z - 5;
    test.setWalkPosition(500, gateZ + 3, 0);
    api.updatePrompt();
    test.setWalkPosition(500, gateZ - 3, 0);
    api.updatePrompt();
  });
  const transitionDiagnostics = await page.evaluate(() => ({ trigger: window.__coastlineTransitionTest.autoTriggerState(), status: window.__coastlineTransitionTest.status(), player: window.__coastlineTransitionTest.playerState() }));
  await expect.poll(() => page.evaluate(() => window.__coastlineTransitionTest.status().activeWorldId), { timeout: 5000 }).toBe('city');
  const state = await page.evaluate(() => window.__coastlineTransitionTest.playerState());
  expect(state.mode, JSON.stringify(transitionDiagnostics)).toBe('walk');
  expect(state.vehicleIndex).toBe(-1);
});

test('horse rider remains mounted and visible when returning from Homey Island to the city', async ({ page }) => {
  await openGame(page);
  await waitForCityHorse(page);
  expect(await dismountAndEnterHorse(page)).toBe(true);
  await page.evaluate(async () => {
    const api = window.__coastlineTransitionTest;
    await api.transition('city-to-island');
    const horse = window.__coastlinePlayer.vehicle;
    const gateZ = api.bridgeZones().islandApproach.z - 5;
    const move = z => {
      horse.x = 500; horse.z = z;
      horse.g.position.set(500, window.__coastlineTest.groundY(500, z), z);
      window.__coastlinePlayer.x = 500; window.__coastlinePlayer.z = z;
    };
    move(gateZ + 3); api.updatePrompt();
    move(gateZ - 3); api.updatePrompt();
  });
  await expect.poll(() => page.evaluate(() => window.__coastlineTransitionTest.status().activeWorldId), { timeout: 5000 }).toBe('city');
  const state = await page.evaluate(() => {
    const horse = window.__coastlinePlayer.vehicle;
    return {
      mode: window.__coastlinePlayer.mode,
      kind: horse?.kind,
      visible: horse?.g?.visible,
      riderAttached: window.__coastlineAvatar.parent === horse?.mountSocket,
    };
  });
  expect(state).toEqual({ mode: 'vehicle', kind: 'horse', visible: true, riderAttached: true });
});

test('player can exit a vehicle on the city-side bridge deck outside ordinary city bounds', async ({ page }) => {
  await openGame(page);
  const state = await page.evaluate(() => {
    const test = window.__coastlineTest;
    test.setVehiclePosition(0, -800, 0);
    test.exitVehicle();
    const player = window.__coastlineTransitionTest.playerState();
    return {
      mode: player.mode,
      vehicleIndex: player.vehicleIndex,
      bridgeY: window.__coastlineTransitionTest.bridgeSurfaceY(player.position.x, player.position.z),
      x: player.position.x,
      z: player.position.z,
    };
  });
  expect(state.mode).toBe('walk');
  expect(state.vehicleIndex).toBe(-1);
  expect(state.bridgeY).not.toBeNull();
  expect(Math.abs(state.x)).toBeLessThan(2);
  expect(state.z).toBeLessThan(-700);
});


test('residential city homes keep driveway gates and walks open while fences and raised gardens block movement', async ({ page }) => {
  await openGame(page);
  const state = await page.evaluate(() => {
    const api = window.__coastlineTest;
    const houses = api.buildingRoster().filter(building => building.purpose === 'residential');
    return {
      houses: houses.map(building => building.name).sort(),
      gates: [api.buildingBlocked(-180, -156, 0.5), api.buildingBlocked(180, -37, 0.5)],
      rearFences: [api.buildingBlocked(-180, -204, 0.5), api.buildingBlocked(180, -83, 0.5)],
      gardenBeds: [api.buildingBlocked(-202, -181, 0.25), api.buildingBlocked(159, -61, 0.25)],
      frontWalks: [api.buildingBlocked(-180, -140, 0.5), api.buildingBlocked(180, -20, 0.5)],
      parkingLotCount: api.worldPerformanceState().parkingLotCount,
    };
  });
  expect(state.houses).toEqual(['Bayview Cottage', 'Seabreeze Home']);
  expect(state.gates).toEqual([false, false]);
  expect(state.rearFences).toEqual([true, true]);
  expect(state.gardenBeds).toEqual([true, true]);
  expect(state.frontWalks).toEqual([false, false]);
  expect(state.parkingLotCount).toBe(2);
});

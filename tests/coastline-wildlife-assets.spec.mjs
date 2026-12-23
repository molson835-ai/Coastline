import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import {
  COASTLINE_WILDLIFE_ASSETS,
  getCoastlineTargetScale,
  getCoastlineWildlifePlacementPlan,
  isCoastlineCaveThreshold,
} from '../coastline-wildlife-assets.js';
import {
  COASTLINE_CAVE_PORTAL_CLEAR_WIDTH,
  COASTLINE_CAVE_THRESHOLD,
  getCoastlineCaveColliders,
  isCoastlineCavePointBlocked,
} from '../coastline-island-regions.js';

const read = path => readFile(new URL('../' + path, import.meta.url), 'utf8');

test('wildlife placement includes six City mounts and one locally-owned mount per outdoor island', () => {
  const city = getCoastlineWildlifePlacementPlan('city');
  assert.equal(city.length, 6);
  assert.equal(city.filter(item => item.kind === 'horse').length, 3);
  assert.equal(city.filter(item => item.kind === 'ostrich').length, 3);
  assert.equal(new Set(city.map(item => item.key)).size, city.length);
  for (const worldId of ['island', 'waterfront', 'port']) {
    const plan = getCoastlineWildlifePlacementPlan(worldId);
    assert.equal(plan.length, 1, worldId + ' gets one ambient mount');
    assert.ok(['horse', 'ostrich'].includes(plan[0].kind));
  }
  assert.deepEqual(getCoastlineWildlifePlacementPlan('homey-garage'), []);
});

test('animal scales normalize to plausible world-unit heights', () => {
  assert.ok(Math.abs(getCoastlineTargetScale('horse', 2.12) * 2.12 - 2.05) < 1e-9);
  assert.ok(Math.abs(getCoastlineTargetScale('ostrich', 2.4) * 2.4 - 2.25) < 1e-9);
  assert.equal(getCoastlineTargetScale('horse', 0), 1);
});

test('cave threshold triggers only on foot inside Waterfront portal radius', () => {
  const onThreshold = { worldId: 'waterfront', mode: 'walk', ...COASTLINE_CAVE_THRESHOLD };
  assert.equal(isCoastlineCaveThreshold(onThreshold), true);
  assert.equal(isCoastlineCaveThreshold({ ...onThreshold, x: 518.6 }), true, 'left side of the three-metre portal is usable');
  assert.equal(isCoastlineCaveThreshold({ ...onThreshold, x: 521.4 }), true, 'right side of the three-metre portal is usable');
  assert.equal(isCoastlineCaveThreshold({ ...onThreshold, x: 518.5 }), false, 'blocked left portal jamb cannot trigger CTM');
  assert.equal(isCoastlineCaveThreshold({ ...onThreshold, x: 521.5 }), false, 'blocked right portal jamb cannot trigger CTM');
  assert.equal(isCoastlineCaveThreshold({ ...onThreshold, x: onThreshold.x + 2.5 }), false);
  assert.equal(isCoastlineCaveThreshold({ ...onThreshold, worldId: 'city' }), false);
  assert.equal(isCoastlineCaveThreshold({ ...onThreshold, mode: 'vehicle' }), false);
  assert.equal(isCoastlineCaveThreshold({ ...onThreshold, mode: 'interior' }), false);
});

test('cave rock collision leaves a walkable doorway and blocks the mountain sides and rear', () => {
  const colliders = getCoastlineCaveColliders();
  assert.ok(colliders.length >= 9);
  assert.ok(colliders.some(c => c.name.includes('portal-jamb')));
  assert.equal(COASTLINE_CAVE_PORTAL_CLEAR_WIDTH, 3);
  for (const z of [538.5, 539.5, 540.5, 541.5, 542.5, 543.5, 544.5]) {
    assert.equal(isCoastlineCavePointBlocked(520, z, 0.45), false, 'centered approach corridor remains clear at z=' + z);
  }
  assert.equal(isCoastlineCavePointBlocked(518.5, COASTLINE_CAVE_THRESHOLD.z, 0.45), true, 'left portal jamb blocks capsule at edge');
  assert.equal(isCoastlineCavePointBlocked(521.5, COASTLINE_CAVE_THRESHOLD.z, 0.45), true, 'right portal jamb blocks capsule at edge');
  assert.equal(isCoastlineCavePointBlocked(518.6, COASTLINE_CAVE_THRESHOLD.z, 0.45), false, 'left side of the 3m clear doorway remains traversable');
  assert.equal(isCoastlineCavePointBlocked(521.4, COASTLINE_CAVE_THRESHOLD.z, 0.45), false, 'right side of the 3m clear doorway remains traversable');
  assert.equal(isCoastlineCavePointBlocked(514, COASTLINE_CAVE_THRESHOLD.z, 0.45), true, 'left stone shoulder blocks foot movement');
  assert.equal(isCoastlineCavePointBlocked(526, COASTLINE_CAVE_THRESHOLD.z, 0.45), true, 'right stone shoulder blocks foot movement');
  assert.equal(isCoastlineCavePointBlocked(520, 558, 0.45), true, 'rear of mountain is solid behind the north-facing cave body');
  assert.equal(isCoastlineCavePointBlocked(508, 558, 0.45), true, 'side/rear mountain is solid');
});

test('cave mouth is seated on its portal and dungeon contains a visible open exit door', async () => {
  const [regions, transitions] = await Promise.all([
    read('coastline-island-regions.js'),
    read('coastline-world-transitions.js'),
  ]);
  assert.match(regions, /const cavePortalZ = caveZ - 1\.6/);
  assert.match(regions, /pillar\.position\.set\(caveX \+ side \* 2\.2, edgeY \+ 1\.14, cavePortalZ - \.28\)/, 'pillars sit just in front of the shared portal plane');
  assert.match(regions, /new THREE\.ExtrudeGeometry\(archShape, \{ depth: \.22, bevelEnabled: false, curveSegments: 18 \}\)/, 'arch is a shallow solid ring');
  assert.match(regions, /entranceArch\.position\.set\(caveX, edgeY, cavePortalZ - \.22\)/, 'arch rear face terminates at the shared portal plane');
  assert.match(regions, /mountainShape\.holes\.push\(portalOpening\)/, 'the cave mouth is cut into the mountain shell');
  assert.match(regions, /darkness\.position\.set\(caveX, edgeY \+ 2\.1, cavePortalZ \+ \.06\)/, 'darkness sits just inside the cut-out');
  assert.doesNotMatch(regions, /cave\.position\.z\s*=/, 'do not translate absolute-coordinate cave geometry away from its colliders');
  assert.match(transitions, /coastline-electric-dungeon-exit-doorway/);
  assert.match(transitions, /coastline-electric-dungeon-exit-door-leaf/);
  assert.match(transitions, /coastline-electric-dungeon-exit-sign/);
  assert.match(transitions, /coastlineDoorOpen\s*=\s*true/);
  assert.match(transitions, /coastlineCavePortalPlaneZ/);
  assert.match(transitions, /exitDoorway\.position\.set\(520,floorY,cavePortalPlaneZ\)/, 'interior exit door must use the live cave portal plane');
  assert.match(transitions, /exitSign\.userData\.coastlineOwnedTextures=\[exitSignTexture\]/);
  assert.match(transitions, /for\s*\(const texture of data\.coastlineOwnedTextures\s*\|\|\s*\[\]\)\s*texture\.dispose\?\.\(\)/, 'the generated exit-sign texture must be disposed with its streamed world');
});

test('wildlife loader uses GLB animation, rider socket, source paths, and CTM-owned root lifecycle', async () => {
  const [loader, transitions, game, packageBuilder, replacementRuntime] = await Promise.all([
    read('coastline-wildlife-assets.js'),
    read('coastline-world-transitions.js'),
    read('game-v3.html'),
    read('scripts/build-itch.mjs'),
    read('coastline-replacement-runtime.js'),
  ]);
  assert.match(loader, /GLTFLoader/);
  assert.match(loader, /AnimationMixer/);
  assert.match(loader, /Do not apply Warhorse clips to the ostrich/);
  assert.match(loader, /coastlineProceduralBaseRotation/);
  assert.match(loader, /key\.includes\('canter'\) \|\| key\.includes\('run'\)/);
  assert.match(loader, /saddle_socket/);
  assert.match(loader, /skeletonUtils\?\.clone/);
  assert.match(loader, /coastline-ostrich-normalized|model\.rotation\.y \+= -Math\.PI \/ 2/);
  assert.doesNotMatch(loader, /loadCaveIntoRoot|assets\/cave-entrance\.glb/, 'wildlife loader must not create a competing cave visual');
  assert.match(loader, /assets\/animals\/warhorse-lite\.glb/);
  assert.match(loader, /window\.__COASTLINE_WARHORSE_ASSET_AVAILABLE__ === true/);
  assert.match(loader, /if \(horseAssetAvailable\)[\s\S]*?fetch\(config\.local/);
  assert.doesNotMatch(loader, /loadWarhorseFromArchive|Warhorse_Lite_v1\.0\.0\.zip/);
  assert.match(loader, /__COASTLINE_WARHORSE_ASSET_AVAILABLE__ === true/);
  assert.match(packageBuilder, /window\.__COASTLINE_PACKAGED_ASSETS__=true/);
  assert.doesNotMatch(packageBuilder, /assets\/3_evil_rock_mountains_with_cave_stylized\.glb/, 'retired cave asset must not be shipped in the mobile package');
  assert.equal(COASTLINE_WILDLIFE_ASSETS.ostrich.license, 'CC0');
  assert.match(transitions, /coastlineWildlifeAssets\?\.attachWorld/);
  assert.match(transitions, /coastlineWildlifeAssets\?\.detachWorld/);
  assert.match(transitions, /electric-dungeon-main-passage-west-rib/);
  assert.match(transitions, /electric-dungeon-natural-watercourse-divider/);
  assert.match(transitions, /electric-dungeon-hidden-watercourse-reflection/);
  assert.match(transitions, /electric-dungeon-watercourse-mineral-seam/);
  assert.doesNotMatch(transitions, /electric-dungeon-maze-dead-end-marker/);
  assert.match(transitions, /electric-dungeon-landmark-/);
  assert.match(transitions, /destinationSpawn:\{x:520,y:islandGroundY\(\),z:537\.5,rotationY:Math\.PI\}/, 'dungeon return points outside facing away from the portal at island height');
  assert.match(transitions, /id:'homey-garage-to-island'[\s\S]*?z:484,rotationY:Math\.PI/, 'Homey vehicle arrival points out of the garage');
  assert.match(transitions, /id:'homey-garage-to-house'[\s\S]*?z:508\.5,rotationY:Math\.PI/, 'house interior arrival faces into the room, away from its door');
  assert.match(game, /isCoastlineCaveThreshold/);
  assert.match(game, /steer=THREE\.MathUtils\.clamp\(\(keys\.a\?1:0\)-\(keys\.d\?1:0\),-1,1\)/, 'D-pad controls follow the behind-car screen-space convention');
  assert.doesNotMatch(game, /driveStick|touchSteer|driveControls/, 'joystick is removed in favor of the D-pad');
  assert.match(game, /document\.addEventListener\('visibilitychange'/, 'touch input clears when the app is backgrounded');
  assert.match(game, /document\.querySelectorAll\('\.touch \[data-k\]'\)/, 'D-pad buttons share pointer-safe input handling');
  assert.match(game, /data-steer-button/, 'button steering remains available outside driving mode');
  assert.match(game, /roadster|convertible|open\.?top/i, 'open-top vehicle can show a seated driver');
  assert.match(game, /coastlineOpenTopDriver&&avatar\.parent===v\.g/, 'open-top driver is restored to the world when exiting');
  assert.match(game, /const threshold=COASTLINE_CAVE_THRESHOLD/, 'automatic cave threshold uses the shared portal contract');
  assert.match(game, /didCrossGarageThreshold\(previous,current,\{\.\.\.threshold,halfWidth:threshold\.radius,direction:'in'\}\)/, 'cave entry is triggered by crossing the threshold');
  assert.match(game, /didCrossGarageThreshold\(previous,current,\{\.\.\.threshold,halfWidth:threshold\.radius,direction:'out'\}\)/, 'cave exit is triggered by crossing the threshold');
  assert.doesNotMatch(game, /world==='waterfront'&&electricLemonadeNear\(electricLemonadePoints\.cave\)/, 'cave entry must not require an interaction button');
  assert.doesNotMatch(game, /world==='electric-lemonade-dungeon'&&electricLemonadeNear\(electricLemonadePoints\.exit\)/, 'cave exit must not require an interaction button');
  assert.doesNotMatch(loader, /cave\.rotation\.set|proceduralDarkness|coastlineCaveGLB/, 'legacy cave GLB transforms and state are no longer active');
  assert.match(replacementRuntime, /coastlineCaveVisualOwner = 'procedural-portal-cut-mountain'/);
  assert.doesNotMatch(replacementRuntime, /3_evil_rock_mountains_with_cave_stylized\\.glb|GLTFLoader/, 'the competing 24 MB cave replacement is no longer fetched');
  assert.match(replacementRuntime, /coastlineProceduralCaveReady = true/);
  assert.match(game, /wildlifeAssetState/);
  assert.match(packageBuilder, /coastline-wildlife-assets\.js/);
  assert.doesNotMatch(packageBuilder, /assets\/cave-entrance\.glb/, 'retired cave fallback is not shipped');
  assert.doesNotMatch(packageBuilder, /assets\/3_evil_rock_mountains_with_cave_stylized\.glb/, 'unused replacement mountain is no longer shipped');
  assert.match(packageBuilder, /assets\/animals\/ostrich\.glb/);
  assert.doesNotMatch(packageBuilder, /Warhorse_Lite_v1\.0\.0\.zip|extractZipEntry/);
  assert.match(packageBuilder, /assets\/animals\/warhorse-lite\.glb/);
  assert.match(packageBuilder, /horseAssetAvailable/);
  assert.match(packageBuilder, /runtime fallback enabled/);
});

test('repository GLBs are valid binary glTF; licensed Warhorse Lite is optional and never tracked', async () => {
  const [mountain, ostrich, loader, builder, credits, ignore] = await Promise.all([
    readFile(new URL('../assets/3_evil_rock_mountains_with_cave_stylized.glb', import.meta.url)),
    readFile(new URL('../assets/animals/ostrich.glb', import.meta.url)),
    read('coastline-wildlife-assets.js'),
    read('scripts/build-itch.mjs'),
    read('ASSET_CREDITS.md'),
    read('.gitignore'),
  ]);
  const readGlbJson = buffer => {
    assert.equal(buffer.toString('ascii', 0, 4), 'glTF');
    assert.equal(buffer.readUInt32LE(4), 2, 'GLB must be version 2');
    assert.equal(buffer.readUInt32LE(8), buffer.length, 'GLB declared length must match file length');
    const chunkLength = buffer.readUInt32LE(12);
    assert.equal(buffer.toString('ascii', 16, 20), 'JSON');
    return JSON.parse(buffer.toString('utf8', 20, 20 + chunkLength).trim());
  };
  assert.ok(readGlbJson(mountain).meshes?.length, 'active replacement cave formation has mesh geometry');
  assert.ok(readGlbJson(ostrich).meshes?.length, 'ostrich asset has mesh geometry');
  assert.match(ignore, /assets\/animals\/warhorse-lite\.glb/);
  assert.doesNotMatch(loader, /Warhorse_Lite_v1\.0\.0\.zip|loadWarhorseFromArchive/);
  assert.doesNotMatch(builder, /Warhorse_Lite_v1\.0\.0\.zip|extractZipEntry/);
  assert.match(builder, /existsSync\(localHorsePath\)/);
  assert.doesNotMatch(loader, /cave-entrance\.glb|loadCaveIntoRoot/);
  assert.doesNotMatch(builder, /cave-entrance\.glb/);
  assert.match(builder, /horseAssetAvailable/);
  assert.match(credits, /not committed to the public repository/i);
});

test('active wildlife replaces legacy procedural deer and bird flock placeholders', async () => {
  const game = await read('game-v3.html');
  assert.match(game, /createCoastlineWildlifeAssets/);
  assert.doesNotMatch(game, /function makeDeer\(/);
  assert.doesNotMatch(game, /const birdMat=M\(0x302b42/);
  assert.match(game, /deer:0/);
});

test('wildlife simulation is gated to the active world while preserving a mount attached to the active root', async () => {
  const { shouldUpdateCoastlineWildlife } = await import('../coastline-wildlife-assets.js');
  assert.equal(shouldUpdateCoastlineWildlife('city', 'city'), true);
  assert.equal(shouldUpdateCoastlineWildlife('city', 'island'), false);
  assert.equal(shouldUpdateCoastlineWildlife('waterfront', 'port'), false);
  assert.equal(shouldUpdateCoastlineWildlife('island', 'home-interior', true), true);
  assert.equal(shouldUpdateCoastlineWildlife('island', 'home-interior', false), false);
  const source = await readFile(new URL('../coastline-wildlife-assets.js', import.meta.url), 'utf8');
  assert.match(source, /if\s*\(!shouldUpdateCoastlineWildlife\(v\.worldId, activeWorldId, mountedInActiveWorld\)\)\s*\{\s*skippedInactive\+\+;\s*continue/);
  assert.match(source, /diagnostics\.activeWorldId\s*=\s*activeWorldId/);
  assert.match(source, /diagnostics\.lastUpdated\s*=\s*updated/);
  assert.match(source, /diagnostics\.skippedInactive\s*=\s*skippedInactive/);
  assert.match(source, /lastUpdated:\s*diagnostics\.lastUpdated/);
});

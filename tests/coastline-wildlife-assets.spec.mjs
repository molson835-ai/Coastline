import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import {
  COASTLINE_WILDLIFE_ASSETS,
  getCoastlineTargetScale,
  rehomeCoastlineMountOwnership,
  getCoastlineWildlifePlacementPlan,
  isCoastlineCaveThreshold,
} from '../coastline-wildlife-assets.js';
import {
  COASTLINE_CAVE_ENTRANCES,
  COASTLINE_CAVE_PORTAL_CLEAR_WIDTH,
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

test('animal and cave scales normalize to plausible world-unit heights', () => {
  assert.ok(Math.abs(getCoastlineTargetScale('horse', 2.12) * 2.12 - 2.05) < 1e-9);
  assert.ok(Math.abs(getCoastlineTargetScale('ostrich', 2.4) * 2.4 - 2.25) < 1e-9);
  assert.equal(getCoastlineTargetScale('horse', 0), 1);
});

test('cave threshold triggers only on foot inside Waterfront portal radius', () => {
  const threshold = { x: 12, z: 24, radius: 2.25 };
  const onThreshold = { worldId: 'waterfront', mode: 'walk', x: threshold.x, z: threshold.z, threshold };
  assert.equal(isCoastlineCaveThreshold(onThreshold), true);
  assert.deepEqual(COASTLINE_CAVE_ENTRANCES.map(entrance => entrance.id), ['left', 'center', 'right']);
  assert.ok(COASTLINE_CAVE_ENTRANCES.every(entrance => Number.isFinite(entrance.radius) && entrance.radius > 0));
  assert.ok(COASTLINE_CAVE_ENTRANCES.every(entrance => !('x' in entrance) && !('z' in entrance)), 'world positions must come from the loaded GLB');
  assert.equal(isCoastlineCaveThreshold({ ...onThreshold, x: onThreshold.x + 2.5 }), false);
  assert.equal(isCoastlineCaveThreshold({ ...onThreshold, threshold: undefined }), false);
  assert.equal(isCoastlineCaveThreshold({ ...onThreshold, worldId: 'city' }), false);
  assert.equal(isCoastlineCaveThreshold({ ...onThreshold, mode: 'vehicle' }), false);
  assert.equal(isCoastlineCaveThreshold({ ...onThreshold, mode: 'interior' }), false);
});

test('cave collision is owned by the approved visible GLB surface, not retired procedural AABBs', async () => {
  assert.equal(COASTLINE_CAVE_PORTAL_CLEAR_WIDTH, 3);
  const [transitions, regions, game] = await Promise.all([
    read('coastline-world-transitions.js'),
    read('coastline-island-regions.js'),
    read('game-v3.html'),
  ]);
  assert.doesNotMatch(regions, /isCoastlineCavePointBlocked/, 'do not retain an always-clear placeholder for real cave collision');
  assert.match(transitions, /buildMeshSurfaceCollisionIndex/);
  assert.match(transitions, /coastlineCaveSurfaceCollision/);
  assert.match(transitions, /deriveCaveEntranceThresholds/);
  assert.match(transitions, /clearWidth:COASTLINE_CAVE_PORTAL_CLEAR_WIDTH/);
  assert.match(transitions, /new THREE\.Box3\(\)\.setFromObject\(node\)/);
  assert.match(transitions, /sortCaveMountainBoundsLeftToRight\(transformedMountainBounds\)/, 'doorway identity follows transformed spatial order, not numeric GLB suffixes');
  assert.match(transitions, /surfaceCollision\.blocks\(entrance\.x,entrance\.frontZ-4\.5,0\.45\)/);
  assert.match(transitions, /registerCaveTransitions\(caveEntrances,floorY\)/);
  assert.match(transitions, /coastlineCaveEntrances=caveEntrances/);
  assert.match(transitions, /coastlineCaveCollisionReady=true/);
  assert.match(transitions, /measuredCaveEntrances=caveEntrances/);
  assert.match(transitions, /const measuredEntrances=measuredCaveEntrances/);
  assert.match(transitions, /routePoints=points\.map/);
  assert.match(game, /electricLemonadeNearBoots/);
  assert.match(game, /electricLemonadeNearExit/);
  assert.doesNotMatch(game, /COASTLINE_CAVE_THRESHOLD/, 'gameplay must not fall back to guessed cave coordinates');
  assert.doesNotMatch(transitions, /destinationSpawn:\{x:518\.4/);
});

test('wildlife loader uses GLB animation, rider socket, source paths, and CTM-owned root lifecycle', async () => {
  const [loader, transitions, game, packageBuilder, caveThresholds] = await Promise.all([
    read('coastline-wildlife-assets.js'),
    read('coastline-world-transitions.js'),
    read('game-v3.html'),
    read('scripts/build-itch.mjs'),
    read('coastline-cave-thresholds.js'),
  ]);
  assert.match(loader, /GLTFLoader/);
  assert.match(loader, /AnimationMixer/);
  assert.match(loader, /Do not apply Warhorse clips to the ostrich/);
  assert.match(loader, /coastlineProceduralBaseRotation/);
  assert.match(loader, /key\.includes\('canter'\) \|\| key\.includes\('run'\)/);
  assert.match(loader, /saddle_socket/);
  assert.match(loader, /skeletonUtils\?\.clone/);
  assert.match(loader, /coastline-ostrich-normalized|model\.rotation\.y \+= -Math\.PI \/ 2/);
  assert.match(loader, /assets\/animals\/warhorse-lite\.glb/);
  assert.match(loader, /window\.__COASTLINE_WARHORSE_ASSET_AVAILABLE__ === true/);
  assert.match(loader, /if \(horseAssetAvailable\)[\s\S]*?fetch\(config\.local/);
  assert.doesNotMatch(loader, /loadWarhorseFromArchive|Warhorse_Lite_v1\.0\.0\.zip/);
  assert.match(loader, /__COASTLINE_WARHORSE_ASSET_AVAILABLE__ === true/);
  assert.match(packageBuilder, /window\.__COASTLINE_PACKAGED_ASSETS__=true/);
  assert.equal(COASTLINE_WILDLIFE_ASSETS.ostrich.license, 'CC0');
  assert.match(transitions, /coastlineWildlifeAssets\?\.attachWorld/);
  assert.match(transitions, /coastlineWildlifeAssets\?\.detachWorld/);
  assert.match(transitions, /addCaveRoute\('center-electric-cavern'/);
  assert.match(transitions, /addCaveRoute\('left-labyrinth'/);
  assert.match(transitions, /addCaveRoute\('right-labyrinth'/);
  assert.match(transitions, /left-west-alcove/);
  assert.match(transitions, /right-west-dead-end/);
  assert.match(transitions, /destinationSpawn:\{x:entrance\.x,y:floorY,z:entrance\.frontZ-4\.5,rotationY:Math\.PI\}/, 'each cave return spawn is derived from its own measured doorway and faces outward');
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
  assert.match(game, /activeCaveEntrance\.threshold=entrance/, 'the selected measured entrance is retained for its matching return');
  assert.match(game, /electricLemonadeNearExit/, 'the return interaction uses the measured active entrance');
  assert.doesNotMatch(loader, /loadCaveIntoRoot|assets\/cave-entrance\.glb/, 'obsolete single-cave GLB is no longer loaded');
  assert.match(transitions, /prepareWaterfrontCaveFormation=async root/);
  assert.match(transitions, /getCaveMountainIdFromNode\(node\)/, 'runtime resolves mountain IDs from the authored GLB hierarchy');
  assert.match(caveThresholds, /function getCaveMountainIdFromNode/, 'the resolver is centralized and covered by hierarchy-focused unit tests');
  assert.match(transitions, /formation\.rotation\.y=Math\.PI/, 'all three approved cave entrances face the front approach');
  assert.match(game, /wildlifeAssetState/);
  assert.match(packageBuilder, /coastline-wildlife-assets\.js/);
  assert.doesNotMatch(packageBuilder, /assets\/animals\/ostrich\.glb/, 'the unused unrigged ostrich model is excluded from the downloadable package');
  assert.match(packageBuilder, /coastline-cave-thresholds\.js/, 'the dynamic cave threshold module is included in the standalone itch package');
  assert.doesNotMatch(packageBuilder, /Warhorse_Lite_v1\.0\.0\.zip|extractZipEntry/);
  assert.match(packageBuilder, /assets\/animals\/warhorse-lite\.glb/);
  assert.match(packageBuilder, /horseAssetAvailable/);
  assert.match(packageBuilder, /runtime fallback enabled/);
});

test('repository GLBs are valid binary glTF; licensed Warhorse Lite is optional and never tracked', async () => {
  const [caveFormation, ostrich, loader, builder, credits, ignore] = await Promise.all([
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
  const caveJson = readGlbJson(caveFormation);
  assert.equal(caveJson.meshes?.length, 4, 'approved formation contains three mountain meshes plus the authored ladder');
  const caveMountainIds = new Set((caveJson.nodes || []).map(node => {
    const match = String(node.name || '').match(/^Cave[_ ]Rock[_ ]Mountain([123])(?:_|$)/i);
    return match ? Number(match[1]) : null;
  }).filter(Number.isInteger));
  assert.deepEqual([...caveMountainIds].sort(), [1, 2, 3], 'approved GLB exposes all three authored mountain mesh names recognized by the runtime');
  assert.ok(readGlbJson(ostrich).meshes?.length, 'ostrich asset has mesh geometry');
  assert.match(ignore, /assets\/animals\/warhorse-lite\.glb/);
  assert.doesNotMatch(loader, /Warhorse_Lite_v1\.0\.0\.zip|loadWarhorseFromArchive|cave-entrance\.glb/);
  assert.doesNotMatch(builder, /Warhorse_Lite_v1\.0\.0\.zip|extractZipEntry/);
  assert.match(builder, /existsSync\(localHorsePath\)/);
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

test('a ridden mount is transferred from the old world owner to the active island before the source unloads',()=>{
 const oldRoot={name:'city'},nextRoot={name:'island'},mount={occupied:true,g:{parent:nextRoot},worldRoot:oldRoot,worldId:'city',x:510,z:520,homeX:0,homeZ:0};
 const attached=new Map([[oldRoot,[mount,{id:'other'}]],[nextRoot,[]]]);
 assert.equal(rehomeCoastlineMountOwnership(mount,{activeRoot:nextRoot,activeWorldId:'island',attached}),true);
 assert.deepEqual(attached.get(oldRoot).map(x=>x.id||'mount'),['other']);
 assert.deepEqual(attached.get(nextRoot),[mount]);
 assert.equal(mount.worldRoot,nextRoot);assert.equal(mount.worldId,'island');assert.equal(mount.homeX,510);assert.equal(mount.homeZ,520);
 assert.equal(rehomeCoastlineMountOwnership(mount,{activeRoot:nextRoot,activeWorldId:'island',attached}),false);
});

test('unrigged ostrich asset is skipped in favor of a compact animated procedural model', async () => {
  const [loader, packageBuilder] = await Promise.all([read('coastline-wildlife-assets.js'), read('scripts/build-itch.mjs')]);
  assert.equal(COASTLINE_WILDLIFE_ASSETS.ostrich.proceduralFallback, true);
  assert.doesNotMatch(packageBuilder, /assets\/animals\/ostrich\.glb/, 'do not ship the unused 17 MB unrigged ostrich model');
  assert.match(loader, /config\?\.proceduralFallback/);
  assert.match(loader, /template\?\.source === 'procedural-fallback'/, 'keep the live fallback instead of disposing a clone with shared resources');
  assert.match(loader, /scene: null, animations: \[\], skeletonUtils: result\.skeletonUtils, source: 'procedural-fallback'/, 'do not allocate an unused second fallback template');
  assert.doesNotMatch(loader, /const fallback = kind === 'horse' \? makeFallbackHorse\(THREE\) : makeFallbackOstrich\(THREE\)/);
  assert.match(loader, /ostrich-tail-feather-instances/);
  assert.match(loader, /new THREE\.InstancedMesh/);
  assert.match(loader, /function makeFallbackHorse\(THREE,variant=0\)/);
  assert.match(loader, /horse-mane-strand-instances/);
  assert.match(loader, /horse-tail-strand-instances/);
  assert.match(loader, /neckBaseRotationX:neck\.rotation\.x/);
  assert.match(loader, /rig\.neckBaseRotationX\?\?0/, 'gait preserves the authored neck angle');
  assert.match(loader, /makeFallbackHorse\(THREE,index%3\)/);
  assert.match(loader, /coastlineProceduralRig=\{legs,knees/);
  assert.match(loader, /rig\.wings/);
});

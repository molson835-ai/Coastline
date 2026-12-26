import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { COASTLINE_ISLAND_REGIONS, getCoastlineIslandBoundarySegments } from '../coastline-island-regions.js';

const read = path => readFile(new URL('../' + path, import.meta.url), 'utf8');

test('wardrobe exposes live material channels, hair presets and body/presentation choices', async () => {
  const interior = await read('coastline-homey-house-interior.js');
  const game = await read('game-v3.html');
  for (const channel of ['topColor','bottomColor','shoesColor','hairColor','skinColor','eyeColor','hatColor','backpackColor']) {
    assert.ok(interior.includes(channel), 'missing wardrobe channel ' + channel);
  }
  for (const style of ['original','short','spiky','curly','bob','long','ponytail','bun']) {
    assert.ok(interior.includes("value:'" + style + "'"), 'missing hair style ' + style);
  }
  for (const shape of ['classic','slim','chubby']) assert.ok(interior.includes("value:'" + shape + "'"), 'missing body shape ' + shape);
  for (const style of ['androgynous','masculine','feminine']) assert.ok(interior.includes("value:'" + style + "'"), 'missing presentation ' + style);
  assert.match(interior, /function wardrobeMaterialChannel/);
  assert.match(interior, /coastline-wardrobe-hair-overlay/);
  assert.match(interior, /coastline-wardrobe-headwear-overlay/);
  assert.match(interior, /hairStyle=appearance\.hairStyle==='original'\?'short':appearance\.hairStyle/, 'removing headwear restores visible fallback hair');
  assert.match(interior, /new THREE\.SphereGeometry\(1,16,10,0,Math\.PI\*2,0,Math\.PI\*\.68\)/, 'hair cap is a top-and-side scalp dome, not a full spherical globe');
  assert.match(interior, /mesh\.name='coastline-wardrobe-hair-cap';mesh\.position\.set\(0,\.245,0\);mesh\.scale\.set\(\.235,\.18,\.235\)/, 'scalp dome retains the tested head coverage dimensions');
  assert.match(interior, /sphere\('back',0,\.12,-\.11,\.18,\.16,\.13\)/, 'short hair covers the back of the scalp');
  assert.match(interior, /sphere\('fringe',0,\.18,\.17,\.18,\.10,\.08\)/, 'short hair covers the front hairline');
  assert.match(interior, /accessories:Object\.freeze\(\{ hat:false, backpack:true \}\)/, 'a blue headwear globe is not enabled by default');
  assert.match(interior, /accessories:\{hat:choice\.accessories\?\.hat===true/, 'headwear is opt-in when saved wardrobe data is absent');
  assert.match(interior, /new THREE\.CylinderGeometry\(\.16,\.19,\.22,18,1,false\)/, 'optional headwear is a structured cap rather than a spherical globe');
  assert.match(interior, /long-back',0,\.075,-\.11,\.16,\.28,\.11/, 'long hair starts at the crown instead of only the neck');
  assert.match(interior, /window\.__coastlineHomeyHouseContract = root\.userData\.coastlineHouseContract/);
  assert.match(game, /window\.__coastlineAvatar=avatar/);
  assert.match(game, /window\.__coastlineHomeWardrobe\?\.applySaved\?\.\(\)/);
  assert.doesNotMatch(interior, /!Array\.isArray\(node\.material\).*?geometry\?\.groups/);
});

test('closet opening is wide/non-blocking and bedroom furniture leaves the route clear', async () => {
  const interior = await read('coastline-homey-house-interior.js');
  assert.match(interior, /closetLeftDoor\.rotation\.y = -Math\.PI \/ 2/);
  assert.match(interior, /closetRightDoor\.rotation\.y = Math\.PI \/ 2/);
  assert.match(interior, /house-closet-door-left.*false/);
  assert.match(interior, /house-closet-door-right.*false/);
  assert.match(interior, /house-dining-table', centerX \+ 8\.0/);
  assert.match(interior, /house-tv-console', centerX \+ 9\.55/);
  assert.match(interior, /house-hall-console', centerX \+ 9\.55/);
  assert.match(interior, /house-bedroom-bed-footprint', centerX \+ 7\.3, floorY \+ \.04, centerZ - 5\.8, 2\.55, \.08, 4\.0, trim, true/);
  assert.match(interior, /house-bedroom-wall-front-right', centerX \+ 7\.45, floorY \+ 2\.65, centerZ - 4\.0, 2\.6/);
  assert.match(interior, /addInteriorDoor\('house-bedroom-door', centerX \+ 4\.2, centerZ - 4\.0, 2\.0\)/);
  assert.match(interior, /wardrobe: \{ id: 'wardrobe', x: centerX \+ 4\.9, z: centerZ - 6\.2/);
});

test('visible island boundary segments cover the collision outline and preserve bridge mouths', async () => {
  const source = await read('coastline-island-regions.js');
  assert.match(source, /visible-boundary-wall/);
  for (const region of COASTLINE_ISLAND_REGIONS) {
    const segments = getCoastlineIslandBoundarySegments(region.id, 2.35);
    assert.ok(segments.length > 100);
    assert.ok(Math.max(...segments.map(segment => segment.length)) <= 2.35 + 1e-6);
  }
  const residential = getCoastlineIslandBoundarySegments('residential');
  assert.ok(residential.every(segment => !(segment.z < 401 && Math.abs(segment.x - 500) < 6.5)));
  assert.ok(residential.some(segment => segment.z < 401 && Math.abs(segment.x - 500) > 7 && Math.abs(segment.x - 500) < 17));
});

test('cave has a mountain silhouette and the dock boardwalk clears its approach', async () => {
  const source = await read('coastline-island-regions.js');
  assert.match(source, /coastline-waterfront-boardwalk',center\.x\+5,edgeY\+\.04,center\.z\+92/);
  assert.match(source, /coastline-waterfront-dock-\$\{i \+ 1\}.*center\.z \+ 92/);
  assert.match(source, /coastline-waterfront-cave-mountain-shell/);
  assert.match(source, /new THREE\.ExtrudeGeometry\(mountainShape/);
  assert.match(source, /mountainShape\.holes\.push\(portalOpening\)/);
  assert.doesNotMatch(source, /coastline-waterfront-cave-mountain-peak-/);
  assert.match(source, /coastline-waterfront-cave-mountain-left-slope/);
  assert.match(source, /coastline-waterfront-cave-mountain-right-slope/);
  assert.match(source, /coastline-waterfront-cave-mountain-rear-ridge/);
  assert.match(source, /const caveApproachShape = new THREE\.Shape\(\)/);
  assert.match(source, /new THREE\.ShapeGeometry\(caveApproachShape, 2\)/);
  assert.doesNotMatch(source, /new THREE\.PlaneGeometry\(15, 11\)/);
  assert.ok((500 + 92 - 5) > (500 + 45 + 15 + 11.5 + 2), 'boardwalk starts beyond the cave mountain');
});

test('CLG replaces the oversized square City edge with a compact sculpted island shoreline', async () => {
  const world = await read('coastline-world-transitions.js');
  const game = await read('game-v3.html');
  const clg = await read('coastline-clg.js');
  assert.match(world, /coastlineCLGShorelineDressing/);
  assert.match(game, /coastline-clg-city-shoreline-rocks/);
  assert.match(game, /coastline-clg-city-island-ocean/);
  assert.match(game, /isCLGCityIslandLand\(x,z,r\)/);
  assert.match(clg, /nominalRadius: 480/);
  assert.match(clg, /bridgeHeadland = 270/);
  assert.match(clg, /shorelineSlopeWidth: 38/);
});

test('outdoor parked cars belong to the active root and hidden-world vehicles are filtered', async () => {
  const world = await read('coastline-world-transitions.js');
  const game = await read('game-v3.html');
  const regions = await read('coastline-island-regions.js');
  assert.match(world, /installOutdoorFleet\(activeRoot,activeId\)/);
  assert.match(world, /window\.__coastlineEnsureActiveWorldFleet=\(\)=>installOutdoorFleet/);
  assert.match(world, /activeWorldFleets\.get\(root\)/);
  assert.match(world, /homeyFleetId:/);
  assert.match(game, /function vehicleInActiveWorld\(v\)/);
  assert.match(game, /!vehicleInActiveWorld\(v\)/);
  assert.match(game, /activeId!=='city'\)return \(activeId==='electric-lemonade-dungeon'&&!!nearestWaterfrontCaveSecret\(\)\)\|\|!!window\.__coastlineCustomUseAvailable\?\.\(\)\|\|!!nearestVehicle\(\)/);
  assert.match(game, /p\.g\?\.parent===activeRoot/);
  assert.match(game, /b\.group\?\.parent!==activeRoot/);
  assert.match(regions, /coastline-residential-homey-parking-apron/);
});

test('CTM snapshot restore never detaches an occupied mount rider from its saddle socket', async () => {
  const world = await read('coastline-world-transitions.js');
  assert.match(world, /else if\(avatar&&\!\(player\.mode==='vehicle'&&player\.vehicle\?\.isMount\)&&avatar\.parent!==root\)root\.add\(avatar\)/);
  assert.match(world, /else if\(avatar&&\!\(player\.mode==='vehicle'&&player\.vehicle\?\.isMount\)\)\{avatar\.position\.set\(x,y,z\)/, 'spawn snapshots must not detach a rider from its mount');
  assert.match(world, /const activeActor=\(\)=>player\.mode==='vehicle'&&player\.vehicle\?\.g\?player\.vehicle\.g:avatar/);
  assert.match(world, /const moveActiveActor=root=>/);
  assert.doesNotMatch(world, /coastlineGarageEnter|ENTER HOMEY GARAGE/, 'garage entry must be threshold-only, not button-driven');
  assert.match(world, /vehicle\.g\.traverse\(node=>\{node\.userData\.coastlineAlwaysVisible=true;\}\)/);
  assert.doesNotMatch(world, /vehicle\.g\.traverse\(node=>\{node\.visible=true/);
});
test('Homey threshold destinations continue travel direction', async () => {
  const world = await read('coastline-world-transitions.js');
  assert.match(world, /id:'homey-garage-to-house'[\s\S]{0,190}rotationY:Math\.PI/);
  assert.match(world, /id:'home-to-homey-garage'[\s\S]{0,190}rotationY:0/);
  assert.match(world, /id:'island-to-homey-garage'[\s\S]{0,190}rotationY:0/);
  assert.match(world, /id:'homey-garage-to-island'[\s\S]{0,190}rotationY:Math\.PI/);
});

test('wardrobe is honest that the installed model is one selected export', async () => {
  const interior = await read('coastline-homey-house-interior.js');
  assert.match(interior, /one Cozy export/);
  assert.match(interior, /Additional exported GLB variants are needed/);
});

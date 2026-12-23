import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const read = path => readFile(new URL('../' + path, import.meta.url), 'utf8');

test('city ground queries sample the same triangulated surface used for rendering', async () => {
  const game = await read('game-v3.html');
  assert.match(game, /terrainSurfaceSampler=createTerrainGridSampler/);
  assert.match(game, /terrainSurfaceSampler\.heightAt\(x,z\)/);
  assert.match(game, /function vehicleGroundY\(x,z,kind=null\)/);
  assert.match(game, /vehicleGroundY\(v\.x,v\.z,kind\)/);
});

test('road crossings have a single raised asphalt cap above overlapping road strips', async () => {
  const game = await read('game-v3.html');
  assert.match(game, /coastline-city-intersection-pad/);
  assert.match(game, /intersectionPadDummy\.position\.set\(x,3\.055,z\)/);\n  assert.match(game, /new THREE\.InstancedMesh\(intersectionPadGeo,roadMat/);
  assert.match(game, /intersectionPadGeo=new THREE\.BoxGeometry\(1,\.18,1\)/);
});

test('pedestrians use pre-impact evasions, varied knockback and meaningful destinations', async () => {
  const game = await read('game-v3.html');
  assert.match(game, /choosePedestrianEvasion\(/);
  assert.match(game, /p\.state==='evade'/);
  assert.match(game, /createPedestrianImpactReaction\(/);
  assert.match(game, /chooseResidentDestination\(/);
  assert.match(game, /residentDestinations=buildings/);
});

test('city population rises modestly without changing island budgets', async () => {
  const regions = await read('coastline-island-regions.js');
  assert.match(regions, /city: Object\.freeze\(\{ traffic: 14, pedestrians: 22 \}\)/);
  assert.match(regions, /port: COASTLINE_ISLAND_REGIONS\[3\]\.population/);
});

test('new gameplay modules are included in offline and downloadable builds', async () => {
  const sw = await read('coastline-sw.js');
  const build = await read('scripts/build-itch.mjs');
  for (const file of ['coastline-ground-surface.js', 'coastline-pedestrian-reactions.js']) {
    assert.ok(sw.includes('./' + file), file + ' must be precached');
    assert.ok(build.includes("'" + file + "'"), file + ' must be packaged');
  }
});

test('every vehicle placement path uses the shared terrain and wheel support function', async () => {
  const game = await read('game-v3.html');
  assert.match(game, /g\.position\.set\(x,vehicleGroundY\(x,z,'car'\),z\)/);
  assert.doesNotMatch(game, /v\.g\.position\.set\(v\.x,groundY\(/);
  assert.doesNotMatch(game, /v\.g\.position\.set\(x,groundY\(/);
  assert.match(game, /onVerticalRoad=road\.withinVertical/);
  assert.match(game, /onHorizontalRoad=road\.withinHorizontal/);
});

test('vehicles use the terrain-following bridge approach surface as support', async () => {
  const game = await read('game-v3.html');
  assert.match(game, /cityBridgeApproachGround\(x,z,approachT\)/);
  assert.match(game, /cityBridgeApproachOffset\(approachT\)/);
});

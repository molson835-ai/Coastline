import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const [game, runtime] = await Promise.all([
  readFile(new URL('../game-v3.html', import.meta.url), 'utf8'),
  readFile(new URL('../coastline-runtime-fix.js', import.meta.url), 'utf8')
]);

test('long road meshes are exempt from origin-based spatial budgeting', () => {
  assert.match(runtime, /o\.userData\?\.coastlineRoadLayer/);
  assert.match(game, /function protectRoadLayer\(mesh\)\{mesh\.userData\.coastlineRoadLayer=true;mesh\.userData\.coastlineAlwaysVisible=true;return mesh\}/);
  assert.match(game, /function buildCityRoad\(route\)[\s\S]*?scene\.add\(protectRoadLayer\(mesh\)\)/);
  assert.match(game, /CITY_ROAD_PURPOSES\.forEach\(buildCityRoad\)/);
  assert.match(game, /buildCityRoad\(CITY_BRIDGE_APPROACH\)/);
  assert.match(game, /ribbonGeometry\(curve,cityBridgeApproachWidth,Math\.max\(256,Math\.ceil\(length\/2\)\),\(_x,_z,t\)=>cityBridgeApproachOffset\(t\),cityBridgeApproachGround\)/, 'the tapered bridge approach uses its terrain-following ribbon');
  assert.match(game, /protectRoadLayer\(dashes\);protectRoadLayer\(edges\)/);
  assert.match(game, /scene\.add\(protectRoadLayer\(sidewalks\),protectRoadLayer\(curbs\),protectRoadLayer\(drains\)\)/);
});

test('regional road markings and creek are protected while inactive rail geometry is omitted', () => {
  assert.match(game, /scene\.add\(protectRoadLayer\(new THREE\.Mesh\(new THREE\.TubeGeometry/);
  assert.match(game, /scene\.add\(protectRoadLayer\(dash\)\)/);
  assert.match(game, /scene\.add\(protectRoadLayer\(new THREE\.Mesh\(ribbonGeometry\(curve,1\.1/);
  assert.doesNotMatch(game, /railCurve|railPoints|tieMat/);
  assert.match(game, /scene\.add\(protectRoadLayer\(creek\)\)/);
});

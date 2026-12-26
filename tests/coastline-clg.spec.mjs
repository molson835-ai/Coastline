Failed to create stream fd: Operation not permitted
Failed to create stream fd: Operation not permitted
Failed to create stream fd: Operation not permitted
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CLG_CITY_ISLAND_PROFILE,
  clgCityIslandRadiusAtAngle,
  sampleCLGCityIsland,
  isCLGCityIslandLand,
  getCLGCityIslandShorelinePoints,
} from '../coastline-clg.js';

test('CLG shoreline is deterministic, irregular, compact, and meets the north bridge landing', () => {
  const north = clgCityIslandRadiusAtAngle(-Math.PI / 2);
  assert.equal(north, CLG_CITY_ISLAND_PROFILE.northBridgeLandingZ * -1);
  const points = getCLGCityIslandShorelinePoints(512);
  assert.equal(points.length, 512);
  assert.ok(Math.min(...points.map(point => point.radius)) >= CLG_CITY_ISLAND_PROFILE.minRadius);
  assert.ok(Math.max(...points.map(point => point.radius)) <= CLG_CITY_ISLAND_PROFILE.maxRadius);
  assert.ok(Math.max(...points.map(point => point.radius)) - Math.min(...points.map(point => point.radius)) > 40);
  assert.deepEqual(points, getCLGCityIslandShorelinePoints(512));
});

test('CLG keeps a narrow bridge headland while compacting the ordinary coastline', () => {
  const north = clgCityIslandRadiusAtAngle(-Math.PI / 2);
  const east = clgCityIslandRadiusAtAngle(0);
  const south = clgCityIslandRadiusAtAngle(Math.PI / 2);
  assert.equal(north, 750, 'the bridge landing remains unchanged');
  assert.ok(east < 560, 'the east coastline no longer carries a 750-unit grass belt');
  assert.ok(south < 540, 'the south coastline remains close to the city core');
  assert.ok(CLG_CITY_ISLAND_PROFILE.nominalRadius < 500);
});

test('CLG reduces the primary island footprint while preserving the full city core', () => {
  assert.equal(isCLGCityIslandLand(0, 0), true);
  assert.equal(isCLGCityIslandLand(240, 240), true);
  assert.equal(isCLGCityIslandLand(0, -750), true);
  assert.equal(isCLGCityIslandLand(0, -770), true, 'the rendered sandy beach slope remains walkable');
  assert.equal(isCLGCityIslandLand(0, -790), false, 'movement stops beyond the outer beach slope');
  assert.equal(isCLGCityIslandLand(0, -800), false);
  assert.equal(isCLGCityIslandLand(600, 0), false, 'ordinary shoreline no longer extends to the old outer ring');
  assert.equal(isCLGCityIslandLand(-90, -680), true, 'the lighthouse remains on the bridge headland');
  assert.equal(isCLGCityIslandLand(820, 0), false, 'movement stops beyond the widest shoreline slope');
  assert.equal(isCLGCityIslandLand(0, 0, 800), false, 'an actor envelope beyond the full shoreline is rejected');
});

test('CLG terrain has a flat urban core, elevated outer hills, and a sloped sandy shoreline', () => {
  const core = sampleCLGCityIsland(0, 0);
  const roadCore = sampleCLGCityIsland(240, 0);
  const hill = sampleCLGCityIsland(-330, -285);
  const beach = sampleCLGCityIsland(0, -770);
  const sea = sampleCLGCityIsland(0, -800);
  assert.equal(core.isLand, true);
  assert.ok(Math.abs(core.height - roadCore.height) < 2);
  assert.ok(hill.height > core.height + 5);
  assert.ok(beach.isLand);
  assert.ok(beach.height < core.height);
  assert.equal(sea.isLand, false);
  assert.ok(sea.height < CLG_CITY_ISLAND_PROFILE.seaLevel);
  assert.ok(beach.color[0] > core.color[0], 'shoreline sand is warmer than inland grass');
});

test('CLG rejects invalid coordinates and invalid shoreline sample counts', () => {
  assert.throws(() => sampleCLGCityIsland(NaN, 0), /finite numbers/);
  assert.equal(isCLGCityIslandLand(Infinity, 0), false);
  assert.throws(() => getCLGCityIslandShorelinePoints(12), /32 to 4096/);
});

test('CLG is integrated into the live game, offline cache, and downloadable package', async () => {
  const fs = await import('node:fs/promises');
  const read = path => fs.readFile(new URL('../' + path, import.meta.url), 'utf8');
  const [game, packageBuilder, serviceWorker, roads, bridges, transitions] = await Promise.all([
    read('game-v3.html'),
    read('scripts/build-itch.mjs'),
    read('coastline-sw.js'),
    read('coastline-city-road-network.js'),
    read('coastline-traversal-contracts.js'),
    read('coastline-world-transitions.js'),
  ]);
  assert.match(game, /from '\.\/coastline-clg\.js'/);
  assert.match(game, /sampleCLGCityIsland\(x,z/);
  assert.match(game, /const CITY=1500,ROADW=12,CLG_TERRAIN_SIZE=1680,CLG_TERRAIN_MIN=-840/);
  assert.match(game, /new THREE\.PlaneGeometry\(CLG_TERRAIN_SIZE,CLG_TERRAIN_SIZE,terrainSegments,terrainSegments\)/);
  assert.match(game, /minX:CLG_TERRAIN_MIN,minZ:CLG_TERRAIN_MIN,stepX:CLG_TERRAIN_SIZE\/terrainSegments,stepZ:CLG_TERRAIN_SIZE\/terrainSegments/);
  assert.match(game, /coastline-clg-city-shoreline-rocks/);
  assert.match(game, /coastline-clg-kawaii-flower-petals/);
  assert.match(game, /coastline-clg-city-island-ocean/);
  assert.match(game, /!isCLGCityIslandLand\(x,z,r\)/);
  assert.match(packageBuilder, /'coastline-clg\.js'/);
  assert.match(serviceWorker, /coastline-static-v83/);
  assert.equal((serviceWorker.match(/'\.\/coastline-clg\.js'/g) || []).length, 2);
  assert.match(roads, /start: -750,[\s\S]*?width: 16/);
  assert.match(bridges, /start: Object\.freeze\(\{ city: -750, island: 390 \}\)/);
  assert.match(bridges, /width: 9\.5/);
  assert.match(transitions, /CITY_MAP_EDGE_Z=-750/);
});

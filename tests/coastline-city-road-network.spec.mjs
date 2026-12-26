import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  CITY_ROAD_COORDINATES,
  CITY_ROAD_HALF_LENGTH,
  CITY_ROAD_PURPOSES,
  CITY_BRIDGE_APPROACH,
  getCityRoadRouteLength,
} from '../coastline-city-road-network.js';
import { DOUGLASSVILLE_LAYOUT } from '../douglassville-layout.js';
import { CITY_RESIDENTIAL_SITES } from '../coastline-city-residential.js';

test('the walkable city core uses a compact 120-unit street grid', () => {
  assert.deepEqual(CITY_ROAD_COORDINATES, [-240, -120, 0, 120, 240]);
  assert.equal(CITY_ROAD_HALF_LENGTH, 240);
});

test('every city street is a bounded block-to-block route with a real destination', () => {
  const streets = CITY_ROAD_PURPOSES.filter(route => route.kind === 'street');
  assert.equal(streets.length, 10);
  for (const route of streets) {
    assert.ok(route.destinations.length > 0, route.id + ' must serve named destinations');
    assert.equal(route.start, -CITY_ROAD_HALF_LENGTH);
    assert.equal(route.end, CITY_ROAD_HALF_LENGTH);
    assert.equal(getCityRoadRouteLength(route), 480);
  }
});

test('the only long city road is the clearly purposeful residential-island bridge approach', () => {
  assert.equal(CITY_BRIDGE_APPROACH.kind, 'bridge-approach');
  assert.equal(CITY_BRIDGE_APPROACH.axis, 'north-south');
  assert.equal(CITY_BRIDGE_APPROACH.coordinate, 0);
  assert.equal(CITY_BRIDGE_APPROACH.start, -750);
  assert.equal(CITY_BRIDGE_APPROACH.end, -240);
  assert.deepEqual(CITY_BRIDGE_APPROACH.destinations, ['Residential Island']);
  assert.equal(CITY_BRIDGE_APPROACH.width, 16);
  assert.equal(getCityRoadRouteLength(CITY_BRIDGE_APPROACH), 510);
  assert.equal(CITY_ROAD_PURPOSES.filter(route => getCityRoadRouteLength(route) > 480).length, 0);
});

test('the retained city buildings all have a street destination', () => {
  const served = new Set(CITY_ROAD_PURPOSES.flatMap(route => route.destinations));
  for (const name of [
    'Auto Works', 'Westside Customs', 'Coastal Performance', 'Harbor Hotel',
    'Sunset Diner', 'Arcade', 'Coastal General Hospital', 'Fire Station',
    'Harbor Police', 'Public Library', 'CITY HALL', 'MARINA MARKET',
    ...CITY_RESIDENTIAL_SITES.map(site => site.name),
  ]) assert.ok(served.has(name), name + ' must be served by a city street');
});

test('regional roads remain only when they connect named destinations', () => {
  assert.deepEqual(
    DOUGLASSVILLE_LAYOUT.roads.map(route => route.id),
    ['monocacy-creek-road'],
  );
  for (const route of DOUGLASSVILLE_LAYOUT.roads) {
    assert.ok(route.destinations?.length, route.id + ' must name a destination beyond its visible pavement');
  }
  assert.deepEqual(DOUGLASSVILLE_LAYOUT.roads[0].points.at(-1), [-120, 0], 'the creek access road must connect back to a real city intersection');
  assert.ok(Math.abs(DOUGLASSVILLE_LAYOUT.roads[0].points[0][0]) < 710, 'the creek access road must begin inside the traversable map boundary');
});

test('compact city road module ships in the downloadable package and offline core', () => {
  const builder = readFileSync(new URL('../scripts/build-itch.mjs', import.meta.url), 'utf8');
  const serviceWorker = readFileSync(new URL('../coastline-sw.js', import.meta.url), 'utf8');
  assert.match(builder, /'coastline-city-road-network\.js'/);
  assert.match(serviceWorker, /'\.\/coastline-city-road-network\.js'/);
});

test('compact city keeps only functional buildings and a static clear environment', () => {
  const game = readFileSync(new URL('../game-v3.html', import.meta.url), 'utf8');
  const layout = readFileSync(new URL('../douglassville-layout.js', import.meta.url), 'utf8');
  const sites = game.match(/const CITY_BUILDING_SITES=Object\.freeze\(\[([\s\S]*?)\]\);/);
  assert.ok(sites, 'the city building roster must remain explicit');
  const functionalSites = [...sites[1].matchAll(/name:'([^']+)',purpose:'([^']+)'/g)];
  assert.equal(functionalSites.length, 10, 'only the ten named service destinations belong in the site roster');
  const positionedSites = [...sites[1].matchAll(/\{x:(-?\d+),z:(-?\d+),[^}]*name:'([^']+)',purpose:'([^']+)'/g)];
  assert.equal(positionedSites.length, 10);
  assert.ok(positionedSites.every(([, x, z]) => Math.abs(Number(x)) <= 180 && Math.abs(Number(z)) <= 180), 'all city services must stay inside the compact four-block core');
  assert.ok(functionalSites.every(([, name, purpose]) => name && purpose && purpose !== 'exploration'));
  assert.match(game, /building\(-60,60,72,64,30,'CITY HALL',99,'civic-services'\)/);
  assert.match(game, /building\(60,-60,66,64,24,'MARINA MARKET',98,'shopping'\)/);
  assert.match(game, /for\(const b of buildings\)b\.interior=createInterior\(b\)/);
  assert.match(game, /const rowhomePositions=\[\];\s*\/\/ Decorative rowhomes are no longer instantiated/);
  assert.match(game, /weather:'clear'/, 'the environment retains a fixed clear-weather state');
  assert.match(game, /setWeather:\(\)=>false/, 'weather changes are disabled');
  assert.doesNotMatch(game, /environmentWeather|rainParticles|createRainSystem/, 'dynamic weather and rain systems are absent');
  assert.match(layout, /landmarks:\s*\[\]/);
  assert.doesNotMatch(game, /parkGround|fieldLineMat/, 'the unserved field landmark outside the compact city must stay removed');
});


test('residential city plan adds two homes with safe yard gates, paths, and solid fence collision', async () => {
  const layout = await import('../coastline-city-residential.js').catch(() => null);
  assert.ok(layout, 'the residential city layout module must exist');
  assert.equal(layout.CITY_RESIDENTIAL_SITES.length, 2);
  assert.equal(layout.CITY_PRESERVED_PARKING_LOTS.length, 2);
  for (const house of layout.CITY_RESIDENTIAL_SITES) {
    for (const lot of layout.CITY_PRESERVED_PARKING_LOTS) {
      assert.ok(Math.abs(house.x - lot.x) >= (house.width + lot.width) / 2 || Math.abs(house.z - lot.z) >= (house.depth + lot.depth) / 2, 'residential infill must preserve active parking lots');
    }
  }
  assert.deepEqual(layout.validateCityResidentialLayout(), []);
  for (const site of layout.CITY_RESIDENTIAL_SITES) {
    const gate = layout.CITY_YARD_GATES.find(item => item.siteId === site.id);
    const path = layout.CITY_YARD_PATHS.find(item => item.siteId === site.id);
    assert.ok(gate, site.id + ' must have a visible, accessible yard gate');
    assert.ok(path, site.id + ' must have a walkable path from the house to the street');
    assert.equal(layout.isCityFenceBlocked(gate.x, gate.z, 0.5), false, site.id + ' gate must remain open');
    assert.equal(layout.isCityFenceBlocked(site.x, site.z - site.depth / 2 - site.yardMargin, 0.5), true, site.id + ' rear fence must be solid');
    const garden = layout.CITY_YARD_GARDENS.find(item => item.siteId === site.id);
    assert.ok(garden, site.id + ' must include planted garden beds');
    assert.equal(layout.isCityResidentialObstacleBlocked(garden.x, garden.z, 0.25), true, site.id + ' raised garden bed must have collision');
    assert.equal(layout.isCityResidentialObstacleBlocked(garden.x, garden.z, 0.25, 0.6), false, site.id + ' low garden bed must be jumpable');
  }
});

test('residential yards are integrated into the live Three.js city without changing world controls or transitions', () => {
  const game = readFileSync(new URL('../game-v3.html', import.meta.url), 'utf8');
  assert.match(game, /from '\.\/coastline-city-residential\.js'/);
  assert.match(game, /for\(const site of CITY_RESIDENTIAL_SITES\)building\(/);
  assert.match(game, /if\(h<21&&purpose!=='residential'\)/);
  assert.match(game, /if\(purpose==='residential'\)\{const plaque=/);
  assert.match(game, /else if\(purpose==='residential'\)\{\s*const porchFloor=/);
  assert.match(game, /purpose==='residential'\?\.48:\.72/);
  assert.match(game, /if\(purpose!=='residential'&&\(style==='retail'\|\|style==='heritage'\)\)/);
  assert.match(game, /CITY_YARD_FENCE_SEGMENTS/);
  assert.match(game, /CITY_YARD_GARDENS/);
  assert.match(game, /CITY_YARD_PATHS/);
  assert.match(game, /isCityResidentialObstacleBlocked\(x,z,r,player\.mode==='walk'\?player\.jumpHeight:0\)/);
  assert.match(game, /function pedestrianBlocked\(x,z,r=\.45\)\{if\(window\.__coastlineWorld2Active\)return false;return CITY_REFERENCE_SOLID_COLLIDERS\.some\(c=>Math\.abs\(x-c\.x\)<c\.width\/2\+r&&Math\.abs\(z-c\.z\)<c\.depth\/2\+r\)\|\|isCityResidentialObstacleBlocked\(x,z,r\)\|\|pedestrians\.some/);
  assert.match(game, /addCityResidentialDetails/);
  const builder = readFileSync(new URL('../scripts/build-itch.mjs', import.meta.url), 'utf8');
  const serviceWorker = readFileSync(new URL('../coastline-sw.js', import.meta.url), 'utf8');
  assert.match(builder, /coastline-city-residential\.js/);
  assert.match(serviceWorker, /coastline-city-residential\.js/);
  assert.match(serviceWorker, /coastline-static-v83/);
});

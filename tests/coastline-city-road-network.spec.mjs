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
  assert.match(game, /building\(-60,60,79,72,55,'CITY HALL',99,'civic-services'\)/);
  assert.match(game, /building\(60,-60,72,72,42,'MARINA MARKET',98,'shopping'\)/);
  assert.match(game, /for\(const b of buildings\)b\.interior=createInterior\(b\)/);
  assert.match(game, /const rowhomePositions=\[\];\s*\/\/ Decorative rowhomes are no longer instantiated/);
  assert.match(game, /weather:'clear'/, 'the environment retains a fixed clear-weather state');
  assert.match(game, /setWeather:\(\)=>false/, 'weather changes are disabled');
  assert.doesNotMatch(game, /environmentWeather|rainParticles|createRainSystem/, 'dynamic weather and rain systems are absent');
  assert.match(layout, /landmarks:\s*\[\]/);
  assert.doesNotMatch(game, /parkGround|fieldLineMat/, 'the unserved field landmark outside the compact city must stay removed');
});

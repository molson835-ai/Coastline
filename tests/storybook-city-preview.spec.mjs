import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const page = readFileSync(new URL('../storybook-city-preview.html', import.meta.url), 'utf8');

test('storybook city is an independent real Three.js scene', () => {
  assert.match(page, /from 'three'/);
  assert.match(page, /new THREE\.Scene\(\)/);
  assert.match(page, /new THREE\.ShapeGeometry/);
  assert.match(page, /new THREE\.PlaneGeometry/);
  assert.match(page, /new THREE\.InstancedMesh/);
});

test('storybook city includes the bridge, plaza, civic destinations and varied shopfronts', () => {
  for (const label of ['Post Office', 'Poppy Cafe', 'Shell & Sail', 'Seaglass Hotel', 'Town Hall', 'Flower Shop', 'Little Library', 'Boardwalk Market', 'Bridge Bakery']) {
    assert.ok(page.includes(label), `missing city destination: ${label}`);
  }
  assert.match(page, /bridgeDeck/);
  assert.match(page, /fountain/);
  assert.match(page, /lighthouse/);
  assert.match(page, /buildingBounds\.push/);
});

test('packaged game hides the web-only prototype shortcut', () => {
  const game = readFileSync(new URL('../game-v3.html', import.meta.url), 'utf8');
  assert.match(game, /if\(window\.__COASTLINE_PACKAGED_ASSETS__\)document\.getElementById\("storybookCityPreviewLink"\)\?\.remove\(\)/);
});

test('both city previews link to each other', () => {
  const game = readFileSync(new URL('../game-v3.html', import.meta.url), 'utf8');
  assert.ok(game.includes('id="storybookCityPreviewLink" href="./storybook-city-preview.html"'));
  assert.ok(page.includes('id="currentCityLink" href="./game-v3.html"'));
});

test('storybook city supports keyboard and mobile touch exploration with collision bounds', () => {
  assert.match(page, /addEventListener\('keydown'/);
  assert.match(page, /#controls button/);
  assert.match(page, /const walkable=/);
  assert.match(page, /const blocked=/);
  assert.match(page, /window\.__coastlineStorybookPreview/);
  assert.match(page, /maximum-scale=1/);
});

test('storybook camera starts behind the explorer and follows the direction of travel', () => {
  assert.match(page, /camera\.position\.set\(player\.x-Math\.sin\(player\.heading\)\*22,9,player\.z-Math\.cos\(player\.heading\)\*22\)/);
  assert.match(page, /camera\.lookAt\(target\)/);
  assert.match(page, /camera\.position\.lerp\(desired/);
});

test('storybook touch controls retain pointer ownership until release or cancellation', () => {
  assert.match(page, /setPointerCapture\?\.?\(e\.pointerId\)/);
  assert.match(page, /pointercancel/);
  assert.doesNotMatch(page, /pointerleave',up/);
  assert.match(page, /addEventListener\('blur'/);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { createRenderCuller } from '../render-culling.js';

function root(visible = true) { return { visible }; }
function entry(id, x, z, options = {}) {
  return {
    id, kind: options.kind || 'building',
    position: { x, z },
    detailRoot: root(options.detailVisible ?? true),
    proxyRoot: options.proxy ? root(false) : null,
    detailDistance: options.detailDistance ?? 100,
    renderDistance: options.renderDistance ?? (options.proxy ? 300 : 100),
    alwaysVisible: options.alwaysVisible || (() => false)
  };
}

test('keeps nearby detailed objects and swaps distant buildings to a proxy', () => {
  const building = entry('building-1', 250, 0, { proxy: true });
  const culler = createRenderCuller({ getPlayerPosition: () => ({ x: 0, z: 0 }), entries: [building] });
  const stats = culler.update(0, true);
  assert.equal(building.detailRoot.visible, false);
  assert.equal(building.proxyRoot.visible, true);
  assert.deepEqual([stats.visibleDetail, stats.visibleProxy, stats.culled], [0, 1, 0]);
  building.position.x = 50;
  culler.update(250);
  assert.equal(building.detailRoot.visible, true);
  assert.equal(building.proxyRoot.visible, false);
});

test('hides objects beyond render distance and re-enters without threshold flicker', () => {
  const tree = entry('tree-1', 350, 0, { proxy: true, detailDistance: 100, renderDistance: 300 });
  const culler = createRenderCuller({ getPlayerPosition: () => ({ x: 0, z: 0 }), entries: [tree], hysteresis: 20 });
  culler.update(0, true);
  assert.equal(tree.detailRoot.visible, false);
  assert.equal(tree.proxyRoot.visible, false);
  tree.position.x = 275;
  culler.update(250);
  assert.equal(tree.proxyRoot.visible, true);
  tree.position.x = 315;
  culler.update(500);
  assert.equal(tree.proxyRoot.visible, true);
  tree.position.x = 330;
  culler.update(750);
  assert.equal(tree.proxyRoot.visible, false);
});

test('gameplay-suppressed roots stay hidden even inside the detail range', () => {
  const building = entry('interior-building', 5, 0, { proxy: true });
  building.isSuppressed = () => true;
  const culler = createRenderCuller({ getPlayerPosition: () => ({ x: 0, z: 0 }), entries: [building] });
  culler.update(0, true);
  assert.equal(building.detailRoot.visible, false);
  assert.equal(building.proxyRoot.visible, false);
  assert.equal(culler.snapshot().culled, 1);
});

test('always-visible player vehicle is retained regardless of distance', () => {
  const vehicle = entry('player-car', 5000, 0, { kind: 'vehicle', alwaysVisible: () => true });
  const culler = createRenderCuller({ getPlayerPosition: () => ({ x: 0, z: 0 }), entries: [vehicle] });
  culler.update(0, true);
  assert.equal(vehicle.detailRoot.visible, true);
  assert.equal(culler.snapshot().byKind.vehicle.detail, 1);
});

test('throttles repeated culling passes and reports per-kind counts', () => {
  const building = entry('building-1', 50, 0);
  const pedestrian = entry('ped-1', 500, 0, { kind: 'pedestrian', renderDistance: 100 });
  const culler = createRenderCuller({ getPlayerPosition: () => ({ x: 0, z: 0 }), entries: [building, pedestrian], intervalMs: 200 });
  culler.update(0, true);
  const skipped = culler.update(100);
  assert.equal(skipped.updateCount, 1);
  const updated = culler.update(220);
  assert.equal(updated.updateCount, 2);
  assert.equal(updated.visibleDetail, 1);
  assert.equal(updated.culled, 1);
  assert.equal(updated.byKind.pedestrian.hidden, 1);
});

test('city LOD keeps distant building silhouettes and trees in proxy range with frequent updates', async () => {
  const fs = await import('node:fs/promises');
  const game = await fs.readFile(new URL('../game-v3.html', import.meta.url), 'utf8');
  assert.match(game, /detailDistance:lowPowerDevice\\?220:320,renderDistance:760,shadowDistance:65/);
  assert.match(game, /detailDistance:150,renderDistance:420,shadowDistance:65/);
  assert.match(game, /detailDistance:105,renderDistance:115,shadowDistance:55,alwaysVisible:\(\)=>player\.vehicle===v\|\|nearestParkedCityCars\.has\(v\)/);
  assert.match(game, /detailDistance:120,renderDistance:130,shadowDistance:40/);
  assert.match(game, /intervalMs:75,hysteresis:32/);
  assert.match(game, /coastline-building-silhouette-proxy/);
  assert.match(game, /coastline-building-roof-silhouette/);
  assert.match(game, /coastline-building-facade-detail-proxy/);
  assert.match(game, /coastline-building-door-proxy/);
  assert.match(game, /for\(const face of \[-1,1\]\)\s*\{\s*for\(let yy=/, 'distant facade proxies cover both street-facing sides and multiple floors');
  assert.match(game, /facadeFeatures\.push\(\{x:sx,y:yy,z:face\*\(b\.d\/2\+\.1\),w:windowWidth,h:windowHeight\}\)/, 'distant proxies preserve repeated upper-floor windows');
  assert.match(game, /facadeDummy\.position\.set\(feature\.x,feature\.y,feature\.z\)/);
  assert.match(game, /new THREE\.InstancedMesh\(new THREE\.BoxGeometry\(1,1,\.08\),windowMat,facadeFeatures\.length\)/, 'distant building proxies retain simplified doors and windows');
  assert.match(game, /proxy\.add\(roofProxy\)/);
});

test('limits detailed shadow casters by distance without hiding nearby geometry', () => {
  const building = entry('building-shadow', 20, 0, { detailDistance: 100, renderDistance: 100 });
  const wall = { castShadow: true };
  const trim = { castShadow: true };
  const decorativeLight = { castShadow: false };
  building.shadowDistance = 60;
  building.detailRoot.children = [wall, trim, decorativeLight];
  const culler = createRenderCuller({
    getPlayerPosition: () => ({ x: 0, z: 0 }),
    entries: [building],
    hysteresis: 20
  });

  const near = culler.update(0, true);
  assert.equal(building.detailRoot.visible, true);
  assert.equal(wall.castShadow, true);
  assert.equal(trim.castShadow, true);
  assert.equal(decorativeLight.castShadow, false);
  assert.equal(near.trackedShadowCastersEnabled, 2);

  building.position.x = 75;
  culler.update(250);
  assert.equal(wall.castShadow, true, 'shadow hysteresis avoids flicker near the cutoff');

  building.position.x = 85;
  const far = culler.update(500);
  assert.equal(building.detailRoot.visible, true, 'full detail remains visible beyond shadow range');
  assert.equal(wall.castShadow, false);
  assert.equal(trim.castShadow, false);
  assert.equal(far.trackedShadowCastersDisabled, 2);
});

test('re-enables nearby shadows when an object returns inside the hysteresis band', () => {
  const tree = entry('tree-shadow', 180, 0, { kind: 'tree', detailDistance: 300, renderDistance: 300 });
  const trunk = { castShadow: true };
  tree.shadowDistance = 150;
  tree.detailRoot.children = [trunk];
  const culler = createRenderCuller({ getPlayerPosition: () => ({ x: 0, z: 0 }), entries: [tree], hysteresis: 20 });

  culler.update(0, true);
  assert.equal(trunk.castShadow, false);
  tree.position.x = 120;
  culler.update(250);
  assert.equal(trunk.castShadow, true);
  assert.equal(tree.detailRoot.visible, true);
});

test('ground-cover shrubs are sampled across the full map instead of exhausting their budget in one corner', async () => {
  const fs = await import('node:fs/promises');
  const game = await fs.readFile(new URL('../game-v3.html', import.meta.url), 'utf8');
  const start = game.indexOf('const bushCandidates=[];');
  const end = game.indexOf('groundCoverStats.bushes=bi;', start);
  assert.ok(start >= 0 && end > start, 'distributed bush candidate selection is present');
  const shrubBuilder = game.slice(start, end);
  assert.match(shrubBuilder, /for\(let x=-690;x<=690;x\+=35\)for\(let z=-690;z<=690;z\+=35\)/);
  assert.match(shrubBuilder, /Math\.floor\(i\*bushCandidates\.length\/bushCount\)/);
  assert.match(shrubBuilder, /scale=\.55\+worldModel\.hash\(z,x,57\)\*\.65/);
  assert.doesNotMatch(shrubBuilder, /&&bi<480/);
});

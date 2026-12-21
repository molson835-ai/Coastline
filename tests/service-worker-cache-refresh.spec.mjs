import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const worker = await readFile(new URL('../coastline-sw.js', import.meta.url), 'utf8');

test('service worker activates a fresh cache generation after deployment', () => {
  const cacheGeneration = worker.match(/const CACHE_NAME='coastline-static-v(\d+)'/);
  assert.ok(cacheGeneration, 'service worker declares a versioned static cache');
  assert.ok(Number(cacheGeneration[1]) > 71, 'deployment cache generation must advance beyond the pre-wildlife v65 cache');
  assert.match(worker, /'\.\/coastline-homey-garage\.js'/);
  assert.match(worker, /'\.\/coastline-homey-house-interior\.js'/);
  assert.match(worker, /'\.\/coastline-vehicle-sizing\.js'/);
  assert.match(worker, /keys\.filter\(k=>k!==CACHE_NAME\)/);
});

const stability = await readFile(new URL('../coastline-stability-v8.js', import.meta.url), 'utf8');

test('service-worker runtime preserves native controls and avoids the obsolete startup overlay', () => {
  assert.match(worker, /coastline-static-v72/);
  assert.match(worker, /id="coastline-stability-v8"/);
  assert.doesNotMatch(worker, /id="coastline-runtime-v31" src="\.\/coastline-runtime-fix\.js"/);
  assert.match(stability, /inputRemapping=false/);
  assert.doesNotMatch(stability, /opposite\(k\)|normalizeTouch|steeringNormalized=true/);
  assert.doesNotMatch(stability, /addEventListener\(['"]keydown['"]/);
  assert.doesNotMatch(stability, /addEventListener\(['"]pointerdown['"]/);
});

test('runtime scripts and styles refresh from network before using cached fallback', () => {
  assert.match(worker, /request\.destination==='script'\|\|request\.destination==='style'/);
  assert.match(worker, /fetch\(new Request\(request,\{cache:'reload'\}\)\)/);
  assert.match(worker, /catch\(\(\)=>caches\.match\(request\)\.then\(cached=>cached\|\|Response\.error\(\)\)/);
});

test('non-runtime assets retain cache-first behavior for offline resilience', () => {
  assert.match(worker, /event\.respondWith\(caches\.match\(request\)\.then\(cached=>\{const network=fetch\(request\)/);
});


test('launcher never waits for service-worker control before opening the game', async () => {
  const launcher = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  assert.doesNotMatch(launcher, /addEventListener\(['"]controllerchange['"]/);
  assert.doesNotMatch(launcher, /await new Promise/);
  assert.match(launcher, /navigator\.serviceWorker\.register/);
  assert.match(launcher, /location\.replace\(target\)/);
});


test('service worker precaches the complete transitive local import graph', async () => {
  const visited = new Set();
  const visit = async path => {
    if (visited.has(path)) return;
    visited.add(path);
    const source = await readFile(new URL('../' + path, import.meta.url), 'utf8');
    const imports = [...source.matchAll(/(?:\bfrom\s*|\bimport\s*)['"]\.\/([^'"]+)['"]/g)].map(match => match[1]);
    for (const dependency of imports) await visit(dependency);
  };
  await visit('game-v3.html');
  for (const runtime of ['coastline-runtime-fix.js', 'coastline-stability-v8.js', 'car-customization.js', 'transition-manager-browser.js']) await visit(runtime);
  const core = worker.match(/const CORE=\[([\s\S]*?)\];/)?.[1] || '';
  const required = worker.match(/const REQUIRED_CORE=\[([\s\S]*?)\];/)?.[1] || '';
  const modules = [...visited].filter(path => path !== 'game-v3.html').map(path => './' + path);
  const missingCore = modules.filter(path => !core.includes("'" + path + "'"));
  const missingRequired = modules.filter(path => !required.includes("'" + path + "'"));
  assert.deepEqual(missingCore, [], 'all transitive local modules must be included in the core cache');
  assert.deepEqual(missingRequired, [], 'all transitive local modules must be required before a new cache generation activates');
});


test('service worker protects the active import graph and tolerates optional precache failures', async () => {
  const game = await readFile(new URL('../game-v3.html', import.meta.url), 'utf8');
  const imports = [...game.matchAll(/\bfrom\s+['"]\.\/([^'"]+)['"]/g)].map(match => './' + match[1]);
  const required = worker.match(/const REQUIRED_CORE=\[([\s\S]*?)\];/)?.[1] || '';
  const missing = [...new Set(imports)].filter(path => !required.includes("'" + path + "'"));
  assert.deepEqual(missing, [], 'every active local module import must be a required cached asset');
  assert.match(worker, /Promise\.allSettled\(CORE\.filter\(url=>!REQUIRED_CORE\.includes\(url\)\)\.map\(url=>cache\.add\(url\)\)\)/);
  assert.match(worker, /Promise\.all\(REQUIRED_CORE\.map\(url=>cache\.add\(url\)\)\)/);
  assert.doesNotMatch(worker, /cache\.addAll\(CORE\)\.catch\(\(\)=>\{\}\)/);
});

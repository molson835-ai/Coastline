import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const worker = await readFile(new URL('../coastline-sw.js', import.meta.url), 'utf8');

test('service worker activates a fresh cache generation after deployment', () => {
  const cacheGeneration = worker.match(/const CACHE_NAME='coastline-static-v(\d+)'/);
  assert.ok(cacheGeneration, 'service worker declares a versioned static cache');
  assert.ok(Number(cacheGeneration[1]) > 66, 'deployment cache generation must advance beyond the pre-wildlife v65 cache');
  assert.match(worker, /'\.\/coastline-homey-garage\.js'/);
  assert.match(worker, /'\.\/coastline-homey-house-interior\.js'/);
  assert.match(worker, /'\.\/coastline-vehicle-sizing\.js'/);
  assert.match(worker, /keys\.filter\(k=>k!==CACHE_NAME\)/);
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


test('service worker precaches every local module imported by the active game', async () => {
  const game = await readFile(new URL('../game-v3.html', import.meta.url), 'utf8');
  const imports = [...game.matchAll(/\bfrom\s+['"]\.\/([^'"]+)['"]/g)].map(match => './' + match[1]);
  const core = worker.match(/const CORE=\[([\s\S]*?)\];/)?.[1] || '';
  const missing = [...new Set(imports)].filter(path => !core.includes("'" + path + "'"));
  assert.deepEqual(missing, [], 'every local module in the active game import graph must be included in the offline core cache');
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

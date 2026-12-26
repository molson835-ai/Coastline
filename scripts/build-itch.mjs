import { copyFile, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const output = path.join(root, 'dist', 'itch-html');
const files = [
  'game-v3.html', 'coastline-clg.js', 'shellwater-village-preview.html', 'shellwater-village-preview.js', 'coastline-kawaii-district.js', 'coastline-city-road-network.js', 'coastline-city-reference-landmarks.js', 'coastline-city-residential.js', 'coastline-asset-swap.js', 'coastline-vehicle-sizing.js', 'assets/Free Low Poly Vehicles Pack by Rgsdev.zip', 'assets/grab3d-cozy-character.glb', 'assets/animals/ostrich.glb', 'ASSET_CREDITS.md', 'vehicle-visual-enhancer.js', 'cinematic-world-upgrade.js', 'coastline-retro-comic.js',

  'car-customization.js', 'world-model.js', 'coastline-ground-surface.js', 'coastline-pedestrian-reactions.js', 'world-engine.js', 'living-world.js', 'coastline-wildlife-assets.js',
  'douglassville-layout.js', 'realism-library.js', 'presentation-runtime.js',
  'cinematic-visual-library.js', 'cinematic-animation-library.js',
  'cinematic-environment-library.js', 'replayability-engine.js', 'coastline-secret-graph.js', 'coastline-discovery-engine.js', 'creekside-overlook.js',
  'npc-agency-engine.js', 'npc-world-slice.js', 'social-rumor-engine.js',
  'player-reputation-engine.js', 'cherry-companion-engine.js', 'cherry-world-observations.js', 'cherry-companion-view.js', 'coastline-runtime-fix.js',
  'coastline-stability-v8.js', 'transition-manager.js', 'transition-manager-browser.js',
  'coastline-sw.js', 'coastline-electric-lemonade-adventure.js', 'coastline-replacement-runtime.js', 'coastline-traversal-contracts.js', 'coastline-world-transitions.js', 'coastline-island-regions.js', 'coastline-homey-garage.js', 'coastline-homey-house-interior.js', 'render-culling.js'
];

for (const file of files) {
  if (!existsSync(path.join(root, file))) throw new Error('Missing runtime file: ' + file);
}
await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });
for (const file of files) {
  const destination = path.join(output, file);
  await mkdir(path.dirname(destination), { recursive: true });
  await copyFile(path.join(root, file), destination);
}
// Warhorse Lite is a local-only licensed input, intentionally not committed to Git.
// A developer may place the GLB at this ignored path after downloading it from the creator.
// Public CI/package builds without that local file remain valid and use the runtime fallback.
const localHorsePath = path.join(root, 'assets/animals/warhorse-lite.glb');
const horseAssetAvailable = existsSync(localHorsePath);
if (horseAssetAvailable) {
  const horseModel = await readFile(localHorsePath);
  if (horseModel.length < 20 || horseModel.toString('ascii', 0, 4) !== 'glTF' ||
      horseModel.readUInt32LE(4) !== 2 || horseModel.readUInt32LE(8) !== horseModel.length) {
    throw new Error('Local Warhorse asset failed GLB v2 integrity checks');
  }
  const horseModelPath = path.join(output, 'assets/animals/warhorse-lite.glb');
  await mkdir(path.dirname(horseModelPath), { recursive: true });
  await writeFile(horseModelPath, horseModel);
}
const sourceHtml = await readFile(path.join(root, 'game-v3.html'), 'utf8');
if (!sourceHtml.includes('</head>')) throw new Error('Game entry point has no closing head tag.');
const html = sourceHtml.replace('</head>', '<script>window.__COASTLINE_PACKAGED_ASSETS__=true;window.__COASTLINE_WARHORSE_ASSET_AVAILABLE__=' + String(horseAssetAvailable) + ';</script></head>');
await writeFile(path.join(output, 'index.html'), html);
let sw = await readFile(path.join(output, 'coastline-sw.js'), 'utf8');
// The website cache may have advanced independently. Give the standalone package
// its own version and cache only files that are actually shipped in this package.
sw = sw.replace(/const CACHE_NAME='[^']+';/, "const CACHE_NAME='coastline-itch-static-v3';");
// Large GLB payload modules are imported only when the world instance needs them; keep them out of the eager offline precache.
const packagedCore = ['./', './index.html', ...files.filter(file => !file.endsWith('-payload.js') && !file.includes('assets/wildlife-payload/') && !file.endsWith('.glb') && !file.endsWith('.zip')).map(file => './' + file)];
sw = sw.replace(/const CORE=\[[^\]]*\];/, "const CORE=[" + packagedCore.map(file => "'" + file + "'").join(',') + "]");
if (!sw.includes("'./index.html'") || !sw.includes('coastline-itch-static-v3')) {
  throw new Error('Unable to configure service-worker cache for the packaged entry point.');
}
await writeFile(path.join(output, 'coastline-sw.js'), sw);

// Fail the release build if any local ES-module dependency is absent from the package.
const packaged = new Set([...files, 'index.html', ...(horseAssetAvailable ? ['assets/animals/warhorse-lite.glb'] : [])]);
for (const file of files.filter(name => name.endsWith('.js') || name.endsWith('.html'))) {
  const source = await readFile(path.join(output, file), 'utf8');
  for (const match of source.matchAll(/(?:from\s*|import\s*)['"](.+?)['"]/g)) {
    const specifier = match[1];
    if (specifier.startsWith('./') && !packaged.has(specifier.slice(2))) {
      throw new Error(file + ' imports missing packaged dependency: ' + specifier);
    }
  }
}
const packagedIndex = await readFile(path.join(output, 'index.html'), 'utf8');
if (packagedIndex !== html || !packagedIndex.includes('window.__COASTLINE_PACKAGED_ASSETS__=true')) {
  throw new Error('Packaged index.html is missing its packaged-asset runtime marker.');
}
for (const match of sw.matchAll(/['"]\.\/([^'"]+)['"]/g)) {
  if (!packaged.has(match[1])) throw new Error('Service worker references missing packaged file: ' + match[1]);
}
console.log('Prepared and validated dist/itch-html with ' + (files.length + 1 + (horseAssetAvailable ? 1 : 0)) + ' files; Warhorse Lite ' + (horseAssetAvailable ? 'included from local licensed GLB.' : 'omitted; runtime fallback enabled.'));

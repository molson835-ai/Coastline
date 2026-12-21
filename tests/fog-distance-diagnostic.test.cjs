const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

// These assertions guard the opt-in diagnostics; baseline visuals must remain the default.
const source = fs.readFileSync(path.join(__dirname, '..', 'game-v3.html'), 'utf8');

test('fog/view-distance diagnostics preserve baseline unless explicitly requested', () => {
  assert.match(source, /fogDensityByMode=\{baseline:\.00085,soft:\.00105,balanced:\.0013,dense:\.00165,off:0\}/);
  assert.match(source, /diagnosticParams\.get\('diagFog'\)/);
  assert.match(source, /\[650,800,1000,1200,1400\]\.includes\(requestedViewDistance\)\?requestedViewDistance:1400/);
  assert.match(source, /new THREE\.PerspectiveCamera\(66,innerWidth\/innerHeight,\.1,diagnosticViewDistance\)/);
  assert.match(source, /fogMode, fogDensity:diagnosticFogDensity, viewDistance:camera\.far/);
});

test('diagnostic values are allow-listed and invalid values fall back safely', () => {
  assert.match(source, /\['baseline','soft','balanced','dense','off'\]\.includes\(diagnosticParams\.get\('diagFog'\)\)/);
  assert.match(source, /\[650,800,1000,1200,1400\]\.includes\(requestedViewDistance\)/);
});

test('mobile horizon keeps distant roads and building proxies inside the camera view', () => {
  const runtime = fs.readFileSync(path.join(__dirname, '..', 'coastline-runtime-fix.js'), 'utf8');
  assert.match(runtime, /far:mobile\?680:600,budgetFar:mobile\?560:450/);
  assert.match(runtime, /Math\.min\(mobile\?620:500,state\.budgetFar\+8\)/);
  assert.match(runtime, /const fogFar=Math\.max\(180,max-4\)/);
  assert.match(runtime, /const target=Math\.min\(state\.far,state\.budgetFar\+70\)/);
});

test('mobile horizon extension preserves adaptive slow-frame and emergency safeguards', () => {
  const runtime = fs.readFileSync(path.join(__dirname, '..', 'coastline-runtime-fix.js'), 'utf8');
  assert.match(runtime, /state\.far=Math\.max\(280,state\.far-35\)/);
  assert.match(runtime, /state\.far=250;state\.budgetFar=190/);
  assert.match(runtime, /state\.far=300;state\.budgetFar=250/);
});

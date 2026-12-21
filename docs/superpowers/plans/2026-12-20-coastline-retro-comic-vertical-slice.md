# Coastline Retro Comic 3D Vertical Slice — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox syntax for tracking.

**Goal:** Introduce a tested, reversible retro-comic cel-shading foundation and apply it to a representative portion of Coastline without changing gameplay or reducing mobile reliability.

**Architecture:** Add a small renderer-agnostic style contract module that exports the palette, toon-ramp construction, and material factory. Integrate it only into selected environment surfaces first (terrain and roads), preserve PBR hero materials and the existing EffectComposer, and expose deterministic diagnostics through the existing test hook. A later rollout will extend the same helper to buildings, vegetation, water, vehicles, characters, and selective outlines after the first slice is visually accepted.

**Tech Stack:** Existing browser-first JavaScript ES modules, Three.js 0.170.0, Node.js built-in test runner, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-20-coastline-retro-comic-3d-art-direction.md`

## Global Constraints

- Preserve the existing Three.js runtime and current renderer/adaptive quality behavior.
- Keep the game genuinely 3D; do not add a full-screen low-resolution filter.
- Preserve exploration, secrets, caves, CTM, controls, vehicles, wildlife, collision, and save data.
- Keep HUD, map labels, and touch controls crisp and unchanged.
- Do not add dependencies, runtime CDN dependencies, paid services, subscriptions, or billable APIs.
- Do not alter the existing cinematic EffectComposer pipeline or remove current shadows, water, fog, or bloom in this slice.
- Keep existing PBR glass, vehicle paint, metal, character, and other hero materials unchanged until separately reviewed.
- Any runtime module added to the game must be added to the service-worker precache and required-core checks.
- Do not merge or deploy without owner approval.

## Files and responsibilities

- Create `coastline-retro-comic.js`: frozen palette, toon-ramp texture factory, material factory, and style version metadata.
- Modify `game-v3.html`: import the helper, apply it to terrain and road surfaces only, and expose a small read-only style diagnostic in `window.__coastlineTest`.
- Create `tests/coastline-retro-comic.spec.mjs`: unit tests for palette immutability, ramp configuration, and material options.
- Create `tests/retro-comic-rendering.spec.cjs`: browser regression test for active terrain/road stylization, preserved PBR/bloom/lighting, crisp HUD, and absence of page errors.
- Modify `package.json`: include the new unit test in `test:engine`.
- Modify `coastline-sw.js`: add the new module to CORE and REQUIRED_CORE.
- Modify `tests/service-worker-cache-refresh.spec.mjs`: assert the module remains precached and required.

## Review Focus

1. Low-power/mobile render path: the style must not add extra full-screen passes or increase pixel ratio.
2. Texture lifecycle: the shared toon ramp must be disposed only with the renderer-owned style resources, not per mesh.
3. Existing special materials: glass, emissive lights, vehicle paint, and transparent water must retain their current material classes and behavior.
4. Browser startup and shader compilation: no uncaught page errors, WebGL shader errors, or new service-worker cache misses.
5. UI layering: DOM-based HUD and touch controls must remain crisp and unaffected by world-material changes.

---

### Task 1: Add the tested retro-comic style foundation

**Files:**
- Create: `coastline-retro-comic.js`
- Create: `tests/coastline-retro-comic.spec.mjs`
- Modify: `package.json`

**Interfaces:**
- Produces `RETRO_COMIC_STYLE_VERSION`, `RETRO_COMIC_PALETTE`, `createRetroComicRamp(THREE)`, and `createRetroComicMaterial(THREE, options)`.
- `createRetroComicRamp(THREE)` returns one 4-step `THREE.DataTexture` with nearest-neighbor sampling, no generated mipmaps, and explicit texture color-space handling.
- `createRetroComicMaterial(THREE, options)` returns a `THREE.MeshToonMaterial` using the shared ramp, preserving caller-provided `color`, `map`, and `vertexColors` options. It does not mutate or dispose the caller's map.

- [x] **Step 1: Write failing unit tests** for the palette values/immutability, four-step ramp configuration, and material option forwarding using a minimal Three-compatible test double.
- [x] **Step 2: Run the targeted unit test** with `node --test tests/coastline-retro-comic.spec.mjs`.
  Expected: FAIL because the module and exports do not exist.
- [x] **Step 3: Implement the smallest helper module** with explicit ownership: the caller owns and disposes the shared ramp; returned materials reference but do not dispose it.
- [x] **Step 4: Run targeted and engine unit tests**.
  Expected: both pass without new warnings.
- [x] **Step 5: Commit** the helper, test, and package script update.

### Task 2: Apply the style to terrain and roads

**Files:**
- Modify: `game-v3.html`
- Create: `tests/retro-comic-rendering.spec.cjs`

**Interfaces:**
- Consume Task 1 exports.
- Expose `window.__coastlineTest.retroComicState()` with `version`, `enabled`, `rampSteps`, `terrainMaterial`, `roadMaterial`, and `heroMaterialsPreserved`.
- The toon ramp is constructed once and shared between the terrain and road materials.
- Terrain keeps its existing vertex colors and terrain texture. Road keeps its existing asphalt texture. Other materials remain unchanged.

- [x] **Step 1: Write the browser regression test** asserting the diagnostic reports the style enabled, four ramp steps, toon terrain/road materials, unchanged MeshStandard/MeshPhysical hero materials, existing bloom, and no page errors; assert a visible HUD element remains a DOM element outside the canvas.
- [x] **Step 2: Run the targeted Playwright test**.
  Expected: FAIL because the style diagnostic and toon materials do not exist.
- [x] **Step 3: Integrate the helper** into `game-v3.html`; apply it only to terrain and road material construction, preserve current renderer settings and composer passes, and add the read-only diagnostic.
- [x] **Step 4: Run targeted browser, graphics-quality, cinematic-rendering, and mobile viewport tests**.
  Expected: PASS; existing graphics quality and cinematic assertions remain true, no page errors.
- [x] **Step 5: Commit** the runtime integration and browser test.

### Task 3: Preserve offline startup and run full verification

**Files:**
- Modify: `coastline-sw.js`
- Modify: `tests/service-worker-cache-refresh.spec.mjs`
- Verify: `package.json`, all existing engine/system/vehicle/browser tests.

**Interfaces:**
- Add `./coastline-retro-comic.js` to both `CORE` and `REQUIRED_CORE`.
- Do not remove or reorder unrelated cache entries or change the runtime patching mechanism.

- [x] **Step 1: Write the failing service-worker test** asserting the new module is in both precache lists and the cache generation advances.
- [x] **Step 2: Run the targeted Node test**.
  Expected: FAIL because the module is not yet listed.
- [x] **Step 3: Add the module to CORE and REQUIRED_CORE** and advance the static cache generation by one.
- [x] **Step 4: Run the complete repository test command** `npm test` plus `npm run package:itch`.
  Expected: PASS with zero test failures and a successful HTML5 package build.
- [x] **Step 5: Commit** the offline-cache change.

### Task 4: Extend comic shading and pixel texture across matte environment materials

**Files:**
- Modify: `coastline-retro-comic.js`
- Modify: `game-v3.html`
- Modify: `tests/coastline-retro-comic.spec.mjs`
- Modify: `tests/retro-comic-rendering.spec.cjs`
- Modify: `tests/itch-package.spec.cjs`

**Interfaces:**
- Add `createRetroComicSurfaceTexture(THREE, options)` to generate deterministic, palette-limited, block-textured terrain/asphalt maps.
- Keep the existing terrain/asphalt texture dimensions and repeat behavior; use four-pixel blocks, nearest magnification, and mipmapped nearest minification.
- Extend the local `M(color, roughness, metalness)` material factory so matte, non-metallic environment materials use the shared toon ramp while glossy and metallic materials retain their original PBR class.
- Extend `retroComicState()` with environment-material coverage and pixel-texture diagnostics.

- [x] **Step 1: Write failing unit tests** for deterministic block patterns, sampling filters, color-space, repeat settings, and metadata.
- [x] **Step 2: Write failing browser/package assertions** for toon-treated vegetation/building materials and unchanged metallic/glass/water materials.
- [x] **Step 3: Run the targeted engine and packaged-browser checks**.
  Expected: FAIL because the pixel-texture helper and environment material conversion do not exist.
- [x] **Step 4: Implement the deterministic DataTexture helper** and convert only matte, non-metallic materials through the shared material factory.
- [x] **Step 5: Run unit, packaged Chromium, graphics-quality, and full gameplay browser checks**.
  Expected: PASS without changing texture dimensions, renderer resolution, extra post-processing passes, or hero PBR materials.
- [x] **Step 6: Commit** the material and texture rollout.

## Acceptance checklist

- [x] The style helper is unit-tested and has explicit shared-resource ownership.
- [x] Terrain and roads use the same four-step cel-shading ramp.
- [x] Existing PBR hero materials, water, bloom, shadows, renderer settings, and UI are preserved.
- [x] The new runtime module is precached and required by the service worker.
- [x] Targeted browser tests and the full repository suite pass.
- [ ] A same-scene desktop/mobile screenshot comparison is reviewed before extending the style to other asset families.
- [x] No merge or production deployment occurs without owner approval.

## Deferred to follow-on slices

- Selective silhouette outlines for hero objects (first evaluate draw-call and mobile costs).
- Pixel/halftone texture atlas and palette-limited material variants for buildings and vegetation.
- Water, vehicles, characters, caves, and exploration-discovery visual treatment.
- HUD/menu comic styling, while retaining crisp text and large touch targets.
- Android physical-device frame-time and screenshot review.

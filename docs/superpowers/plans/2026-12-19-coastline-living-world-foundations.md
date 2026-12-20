# Coastline Living World Foundations Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace generic business rooms and grid-like landscape dressing with exterior-aware interior blueprints and deterministic district-aware environmental placement.

**Architecture:** Keep business and landscape planning in pure JavaScript modules that can be tested without Three.js. Integrate their output into the existing Three.js scene in `game-v3.html`; preserve the existing Homey interior modules and use existing materials/instancing patterns. Package the modules in the standalone HTML build.

**Tech Stack:** ES modules, Three.js already bundled by the game entry point, Node built-in test runner, Playwright.

**Spec:** `docs/superpowers/designs/2026-12-19-coastline-living-world-foundations.md`

## Global Constraints
- No paid dependencies, services, subscriptions, or external infrastructure.
- Preserve mobile performance and current visual quality.
- Preserve Homey interiors, cave systems, Field Notes, and discovery persistence.
- Do not change Cloudflare Workers or deployment settings.
- Keep all generated placements deterministic.

## Review Focus
- Small storefronts and oversized landmark buildings must produce valid room sizes.
- Rotated infill buildings must have matching rotated interior entrances.
- Unrecognized business names must receive a sensible general-service layout.
- Steep, blocked, edge-of-map, or closely spaced landscape candidates must be rejected.
- Dense landscape placement must not create large numbers of unique draw calls.

---

### Task 1: Pure business-interior blueprint

**Files:**
- Create: `coastline-business-interiors.js`
- Test: `tests/coastline-living-world-foundations.spec.mjs`

**Interfaces:**
- Produces `getBusinessInteriorBlueprint(name, exteriorDimensions?)`, returning archetype, room dimensions, palette, walkways, and bounded fixture descriptors.

- [ ] Write the failing business-interior tests in `tests/coastline-living-world-foundations.spec.mjs`.
- [ ] Run `node --test tests/coastline-living-world-foundations.spec.mjs`; expected failure because the module does not exist yet.
- [ ] Implement archetype classification, dimension clamping, palette selection, and distinct fixture layouts.
- [ ] Re-run the focused test and the complete `npm test` suite.

### Task 2: Deterministic district landscape sampler

**Files:**
- Create: `coastline-landscape-placement.js`
- Test: `tests/coastline-living-world-foundations.spec.mjs`

**Interfaces:**
- Produces `getLandscapeProfile(regionId)` and `planLandscapePlacements(options)`.
- The sampler receives `terrainAt(x,z)` and `isBlocked(x,z,kind)` callbacks; it does not know about Three.js or the world engine.

- [ ] Add landscape profile and placement tests before implementation.
- [ ] Run the focused tests to confirm expected missing-module failures.
- [ ] Implement deterministic clustered sampling, slope rejection, blocker checks, bounds checks, and spacing.
- [ ] Re-run focused tests and complete `npm test`.

### Task 3: Integrate business interiors with exterior dimensions and rotation

**Files:**
- Modify: `game-v3.html`
- Modify: `scripts/build-itch.mjs`
- Test: `tests/coastline-living-world-foundations.spec.mjs`

- [ ] Import `getBusinessInteriorBlueprint` into the game entry point.
- [ ] Build the room using blueprint width/depth/wall height, palette, fixtures, and walkways.
- [ ] Apply `b.group.rotation.y` to the interior group.
- [ ] Add browser assertions for a range of building sizes, business archetypes, and rotated infill.
- [ ] Add the module to the standalone package and verify `npm run package:itch`.

### Task 4: Integrate landscape placement with authored city ecology

**Files:**
- Modify: `game-v3.html`
- Test: `tests/coastline-living-world-foundations.spec.mjs`

- [ ] Replace the regular tree grid with a deterministic cluster plan using terrain height and slope, road corridors, buildings, and district-specific species.
- [ ] Replace the uniform ground-cover candidate loop with a compatible deterministic sampler while retaining the existing instanced mesh budgets.
- [ ] Preserve the current world test/debug roster contract, extending it with species and cluster identity.
- [ ] Add browser assertions for spatial clearances, multiple tree variants, and regional vegetation diversity.
- [ ] Run the complete test suite and inspect browser runtime errors.

### Task 5: Mount movement, sound, and world ownership

**Files:**
- Modify: `coastline-mount-behavior.js`
- Modify: `coastline-wildlife-assets.js`
- Modify: `game-v3.html`
- Test: `tests/coastline-mount-behavior.spec.mjs`, `tests/coastline-wildlife-assets.spec.mjs`

- [ ] Keep animal acceleration, top speed, turn response, and collision radius distinct from cars.
- [ ] Prevent idle clips from being aliased to walk/run; use the animal's own clips or procedural joint gait.
- [ ] Use filtered hoof/footfall transients and mute engine/road audio while mounted.
- [ ] Transfer ridden-mount ownership when the active world root changes; verify dismount and island unload/reload.
- [ ] Skip the large unrigged ostrich GLB at runtime and use a compact, instanced-feather procedural rig.
- [ ] Verify mobile packaging and browser tests.

### Task 6: Fit player hair to the actual head

**Files:**
- Modify: `coastline-homey-house-interior.js`
- Test: `tests/coastline-homey-quality-regressions.spec.mjs`

- [ ] Derive hairstyle scale and crown placement from the actual head bounds, not total avatar height.
- [ ] Keep hair attached to the named head pivot and preserve headwear/fallback behavior.
- [ ] Test all saved hairstyle presets and reapplication after model replacement.

### Task 7: Review and integrate

**Files:**
- Modify: `docs/superpowers/designs/2026-12-19-coastline-living-world-foundations.md`
- Modify: `docs/superpowers/plans/2026-12-19-coastline-living-world-foundations.md`

- [ ] Review the full diff for entrance alignment, collision, mobile draw calls, package completeness, and regression risk.
- [ ] Verify all existing and new tests.
- [ ] Open a pull request with a concise summary and test evidence.
- [ ] Merge only after all required checks pass; verify the Pages deployment before claiming the changes are live.

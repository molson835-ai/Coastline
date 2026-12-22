# Waterfront Cave and Hidden Route Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Turn the existing Electric Lemonade cave into a readable, natural-feeling exploration space with one optional, traversable side loop, a fair environmental clue, and persistent discovery.

**Architecture:** Keep the existing Waterfront world, transition manager, Electric Lemonade state, and save adapter. Shape the dungeon interior in the existing game runtime, author deterministic cave progression through the existing mystery/secret-graph pipeline, and use browser tests to prove traversal, purchase independence, persistence, and unchanged entry/exit behavior. Avoid a new subsystem unless inspection proves the existing boundaries cannot support the route.

**Tech Stack:** Existing Three.js runtime in `game-v3.html`, ES modules, `replayability-engine.js`, `coastline-secret-graph.js`, `living-world.js`, Playwright, Node test runner.

**Spec:** `docs/superpowers/specs/2026-12-22-waterfront-cave-hidden-route-design.md`

## Global Constraints

- No three-entrance cave system, new world, combat, enemies, new currency, paid assets, runtime CDN, new dependency, or new hosted service.
- No engine rewrite, save-format replacement, broad art-style change, or unrelated vehicle/control changes.
- Keep stable world IDs and transition IDs; do not change the persisted key or existing secret IDs.
- Test both no-glow and glow states, with no free purchase or balance mutation.
- Automated browser checks are not a substitute for a real Android playtest. Phone readability and traversal remain an explicit release gate.
- No merge or production deployment before the feature's automated gates and owner review are satisfied.
- Preserve existing saves, mobile controls, current transitions, cash, Electric Lemonade purchase behavior, and rocket boots.

## Review Focus

- **Existing save without the new secret:** old snapshots must load unchanged and expose the new first clue without resetting previous secrets; cover with a legacy-memory/secret-graph restore test.
- **No Electric Lemonade purchase:** cave entry and hidden-route discovery must remain possible without glow; cover with a zero-balance browser test.
- **Player-radius edge clearance:** the visible side opening, route bend, and both junctions must admit the on-foot collision radius without clipping; cover with sampled collision probes and a browser traversal test.
- **Repeated or interrupted transitions:** repeated entry/exit and failed-load recovery must leave the active world, lighting, and player state coherent; extend the existing transition regression.
- **Duplicate or invalid discovery interaction:** wrong target/action and repeat interaction must not grant duplicate progress or currency; cover with secret-graph and runtime tests.

---

### Task 1: Add persistent Waterfront cave discovery

**Files:**
- Modify: `replayability-engine.js`
- Modify: `coastline-discovery-engine.js`
- Test: `tests/coastline-secret-graph.spec.mjs`
- Test: `tests/coastline-discovery-engine.spec.mjs`
- Test: `tests/living-world-replayability.spec.mjs`

**Interfaces:**
- Consumes: existing `MYSTERY_SEEDS`, `createSecretGraph`, and `createLivingWorldReplayability`.
- Produces: one new stable mystery ID `waterfront-cave`, with stage IDs `mineral-seam` and `hidden-watercourse`; first stage action `observe/waterfront-mineral-seam`, second stage action `discover/waterfront-hidden-watercourse`. Both stages are scoped to region `waterfront`; the second requires the first and its unlock flag. Add a matching non-placeable Waterfront entry to `DISCOVERY_CATALOG` so the existing Field Notes renderer can display it only after `memory.discover(entryId)` is called.

- [ ] **Step 1: Write failing graph and catalogue tests** proving the first clue is offered only in Waterfront, the second stage is locked, wrong actions/regions do not progress, duplicate actions are idempotent, snapshot/restore retains both stages, and the Field Notes catalogue contains a non-placeable Waterfront note with the same stable stage/action mapping.
- [ ] **Step 2: Run the focused test** with `node --test tests/coastline-secret-graph.spec.mjs tests/living-world-replayability.spec.mjs`; verify the new mystery is absent and the new tests fail for the intended missing-definition reason.
- [ ] **Step 3: Add the minimum two-stage definition** to `MYSTERY_SEEDS` and its matching `DISCOVERY_CATALOG` entry; do not alter existing mystery IDs, stage IDs, or persistence keys. The catalogue entry is not auto-discovered or auto-placed.
- [ ] **Step 4: Run the focused tests** and verify the graph and living-world adapter preserve the new stages through snapshot/restore.
- [ ] **Step 5: Commit** the progression change independently.

### Task 2: Author the cave interior loop and environmental clue

**Files:**
- Modify: `game-v3.html`
- Modify only if required by measured collision geometry: `coastline-island-regions.js`
- Test: `tests/electric-lemonade-runtime.spec.mjs`

**Interfaces:**
- Consumes: existing world ID `electric-lemonade-dungeon`, transitions `waterfront-to-electric-dungeon` and `electric-dungeon-to-waterfront`, current floor bounds (x 504–536, z 537–580), existing `buildingBlocked(x,z,r)`, Electric Lemonade visual state, and existing secret interaction/persistence adapter.
- Produces: a deterministic authored cave floor/wall/rock layout with a main passage, one side branch that reconnects near the rocket-boots alcove, a subtle mineral/water reflection clue, and an interaction target matching Task 1's stable IDs. On successful graph completion, call the existing world-memory discovery method for the matching catalogue ID so the existing Field Notes renderer reveals the entry. Exact coordinates are selected only after mapping current wall and collider placement and sampling player-radius clearance.

- [ ] **Step 1: Write failing browser tests** for main-path traversal, side-loop traversal and reconnection, boot-alcove access, no-glow clue discovery, glow-enhanced clue visibility, and a single persistent Field Notes entry.
- [ ] **Step 2: Run the focused Playwright spec** with `npx playwright test tests/electric-lemonade-runtime.spec.mjs`; verify the new route tests fail because the route/clue is not yet present.
- [ ] **Step 3: Map current dungeon meshes, walls, floor, spawn, exit, pickup, and collider footprint** in the runtime source. Choose route coordinates only after checking the complete player capsule radius against each turn and junction.
- [ ] **Step 4: Implement the minimum geometry and collision changes** in the existing runtime. Reuse existing low-poly rock geometry/materials; keep mesh/material additions bounded; no per-frame clue simulation. Ensure every visible solid rock has matching collision and every visible opening is traversable.
- [ ] **Step 5: Connect the environmental clue to the existing secret graph**. Keep the clue visible at a fair low intensity without glow; glow may improve contrast but must not gate access or progression. Use the existing Field Notes/world-memory route rather than introducing a second save system.
- [ ] **Step 6: Run the focused Playwright spec** and verify route clearance, discovery, Field Notes, and glow/no-glow behavior.
- [ ] **Step 7: Commit** the geometry, collision, and interaction change independently.

### Task 3: Protect cave transitions, purchases, saves, and full regression

**Files:**
- Modify if required: `game-v3.html`
- Modify if required: `tests/electric-lemonade-runtime.spec.mjs`
- Modify if required: `tests/coastline-replacement-gameplay.spec.cjs`
- Test: existing full engine, systems, vehicle, and gameplay suites.

**Interfaces:**
- Consumes: existing cave transition IDs, existing Electric Lemonade purchase and glow state, existing rocket-boots pickup, existing world-memory serialization, and Task 2's authored route.
- Produces: verified regression coverage with no new public transition IDs, save keys, purchases, or controls.

- [ ] **Step 1: Add failing regression assertions** for repeated cave entry/exit, return spawn/heading, exit after using the loop, zero-balance/no-glow access, unchanged cash on discovery, glow cleanup, preserved rocket boots, and old-save restore.
- [ ] **Step 2: Run the targeted Playwright specs** and verify each new assertion fails only where the new behavior is not yet implemented.
- [ ] **Step 3: Make only the smallest integration fixes** required to preserve the existing transition and purchase contracts.
- [ ] **Step 4: Run focused tests**: `node --test tests/coastline-secret-graph.spec.mjs tests/living-world-replayability.spec.mjs` and `npx playwright test tests/electric-lemonade-runtime.spec.mjs tests/coastline-replacement-gameplay.spec.cjs`.
- [ ] **Step 5: Run all project gates**: `npm test` and the repository's required CI workflows on the exact branch head. Report every failure, including unrelated failures.
- [ ] **Step 6: Review the complete diff** against the design and this plan; verify no dependencies, paid assets, external services, save-key changes, or unrelated gameplay changes were introduced.
- [ ] **Step 7: Commit** any final regression-only changes. Do not merge or deploy. Request owner review and a real Android traversal/readability playtest before release.

## Release Gate

Automated checks are necessary but insufficient. Before merge/release, an owner must verify on a real Android phone:
1. The cave entrance is visually aligned with the approach and can be entered/exited on foot.
2. The main route, side loop, both junctions, and rocket-boots alcove are understandable and traversable with touch controls.
3. The clue is discoverable without purchasing Electric Lemonade; glow improves but does not gate it.
4. No clipping, invisible blockers, camera trapping, black/blank geometry, or unreadable Field Notes appear.
5. Existing cash, glow, rocket boots, and saved progress remain intact.

## Rollback

Revert the feature commits on this branch. Because the plan adds only new authored geometry and new secret IDs while preserving existing IDs/keys, rollback must not require rewriting existing save data. Confirm this with the legacy-save test before requesting release.

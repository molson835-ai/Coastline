# Coastline Hidden Discoveries Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add six independent, optional, persistent discoveries to Coastline's City world, with a discovered-only Field Notes notebook.

**Architecture:** A pure deterministic discovery module owns the catalogue and safe placement selection. The existing Three.js game shell renders lightweight primitive props, routes on-foot USE interactions through the existing replayability memory, and displays found notes in a compact panel. The service worker caches the new module.

**Tech Stack:** Existing browser JavaScript ES modules, Three.js r0.170.0, Node built-in test runner, Playwright, existing localStorage world-memory adapter.

**Spec:** `docs/superpowers/specs/2026-12-19-coastline-hidden-discoveries-design.md`

## Global Constraints

- Do not edit or merge the active cave/CTM work in PRs #146 and #147.
- Add no runtime dependencies, paid services, external accounts, or third-party assets.
- Do not change vehicle steering, driving, mobile controls, physics, missions, currency, or world transitions.
- Discoveries are optional and independent; Field Notes lists found entries only.
- Persist through `coastline-world-memory-v1`; do not introduce a second save store.
- Place only in-bounds, non-road, unblocked, adequately separated locations; omit any site with no safe placement.
- Do not run procedural discovery work per render frame.
- Do not merge or deploy.

## Review Focus

- A placement anchor near the map edge must not produce an out-of-bounds object.
- A collision predicate that rejects every candidate must return no placement without throwing or placing an unsafe fallback.
- A discovery already present in localStorage must not reappear after reload.
- Interacting while driving or in another world must not record a City discovery.
- Opening Field Notes before finding anything must not reveal the hidden catalogue.
- Existing USE interactions (garage, bench, pedestrian, vehicle, building, cave/other-world CTM) must retain their precedence and behavior.

---

### Task 1: Deterministic discovery catalogue and placement engine

**Files:**
- Create: `coastline-discovery-engine.js`
- Create: `tests/coastline-discovery-engine.spec.mjs`
- Modify: `package.json`

**Interfaces:**
- Produces: `DISCOVERY_CATALOG`, `chooseDiscoveryPlacements({ seed, worldModel, isBlocked, minSpacing })`, and `getDiscoveredEntries(memory)`.
- `chooseDiscoveryPlacements` returns a subset of catalogue entries extended with finite `x` and `z` coordinates; omitted entries have no safe placement.
- `getDiscoveredEntries(memory)` returns only catalogue entries for which `memory.hasDiscovered(id)` is true.

- [ ] **Step 1: Write failing unit tests** for six unique, complete catalogue entries; discovered-only note retrieval; same-seed placement stability; rejection of out-of-bounds, road, blocked, and too-close candidates; and fail-closed behavior when all candidates are invalid.
- [ ] **Step 2: Run the new test file** with `node --test tests/coastline-discovery-engine.spec.mjs`; confirm failures are caused by the missing module/exports.
- [ ] **Step 3: Implement the frozen catalogue and deterministic bounded candidate search** in `coastline-discovery-engine.js`. Use authored anchor zones and seeded angular offsets. Validate `worldModel.inBounds`, `worldModel.regionAt`, `worldModel.isRoadCorridor`, caller `isBlocked`, and minimum spacing before accepting a position.
- [ ] **Step 4: Add the new test file to `test:systems`** in `package.json`.
- [ ] **Step 5: Run** `node --test tests/coastline-discovery-engine.spec.mjs` and `npm run test:systems`; confirm all pass.
- [ ] **Step 6: Commit** the module, tests, and package script.

### Task 2: Playable world props and Field Notes

**Files:**
- Modify: `game-v3.html`
- Create: `tests/coastline-discovery-gameplay.spec.cjs`

**Interfaces:**
- Consumes Task 1's catalogue, placement selector, and discovered-entry helper.
- Produces: six-or-fewer City-world discovery props, `window.__coastlineTest.discoveryState()` as a compact serializable test probe, and the Field Notes UI.

- [ ] **Step 1: Write failing Playwright tests** for boot-time safe placements, no disclosure of undiscovered notes, on-foot USE availability at a discovery, recording exactly one discovery, hiding the found prop, and restoration after reload.
- [ ] **Step 2: Run the focused Playwright test** and confirm it fails because the discovery gameplay API/UI is not present.
- [ ] **Step 3: Import the discovery engine and construct lightweight primitive Three.js props** after the existing City collision helpers are available. Do not add external assets or per-frame generation.
- [ ] **Step 4: Populate the existing discovery interaction hook** so only on-foot City interactions can record a discovery, and use the existing replayability memory/save function.
- [ ] **Step 5: Add the discovered-only Field Notes panel** with keyboard/touch-accessible open and close controls; use text nodes for note content.
- [ ] **Step 6: Expose a compact serializable discovery test probe** through the existing `window.__coastlineTest` API.
- [ ] **Step 7: Run the focused Playwright test and relevant existing interaction tests**; confirm the new tests pass and existing interactions remain intact.
- [ ] **Step 8: Commit** the gameplay integration and browser tests.

### Task 3: Offline cache, documentation, and full verification

**Files:**
- Modify: `coastline-sw.js`
- Modify: `docs/REPLAYABILITY_DISCOVERY_PROGRAM.md`
- Modify only if needed: existing discovery tests or game integration from Tasks 1–2.

- [ ] **Step 1: Add the new module to the service-worker core asset list** and increment the static cache version.
- [ ] **Step 2: Update the replayability program document** to distinguish the existing foundation from the newly playable six-discovery slice and retain the no-checklist/no-reward constraints.
- [ ] **Step 3: Run** `npm run test:systems`, `npm run test:engine`, `npm run test:vehicle`, the focused discovery Playwright test, and the full `npm test` suite. Record actual results and any environment limitation.
- [ ] **Step 4: Commit** cache and documentation changes.
- [ ] **Step 5: Verify the branch diff and GitHub Actions CI** before opening or updating a draft review PR. Do not merge or deploy.

## Completion Criteria

- All three tasks have their own test evidence and commits.
- The six discoveries are independent, optional, persistent, and placed only when safe.
- Field Notes reveals found entries only.
- Existing interaction and control behavior is preserved by regression tests.
- The full available test suite and branch CI results are reported accurately.
- The branch remains unmerged and undeployed for owner review.

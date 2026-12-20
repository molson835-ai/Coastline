# Coastline Exploration Overhaul Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Turn Coastline into a reliable, curiosity-driven coastal exploration game with fair multi-stage secrets, hidden traversal routes, and a responsive living world.

**Architecture:** Keep the current browser-first Three.js runtime while migrating gameplay truth into deterministic, renderer-agnostic modules. Use the existing world model, world engine, discovery engine, replayability memory, and transition manager; connect them through narrow adapters and validate each slice before expanding content.

**Tech Stack:** Existing JavaScript ES modules, Three.js 0.170.0, current Playwright and Node test suites, GitHub Actions. No new runtime dependency is planned.

**Spec:** `docs/superpowers/specs/2026-12-20-coastline-exploration-design.md`

## Global Constraints

- Preserve the playable main branch and use focused feature branches/PRs.
- The owner has granted standing authorization to merge and deploy Coastline changes once the applicable acceptance gates pass; do not merge or deploy unfinished, failing, or unverified work.
- No paid services, new subscriptions, or mandatory hosted backend.
- Preserve mobile controls and low-power rendering.
- Keep `game-v2.html` as a reference/fallback while the active game evolves.
- Use deterministic seeds for procedural placement and encounter selection.
- Do not expose undiscovered secrets through map pins, HUD counters, or Field Notes.
- Do not claim visual or real-device validation from headless tests.
- Verify third-party code and asset licenses separately before reuse.

## Verified implementation status — 2026-12-20

- **Task 1: startup/cache reliability — partially complete.** PR #158 is merged. The launcher no longer waits for service-worker control, and the active local import graph is required in the versioned cache. Automated engine/system/browser checks passed at merge. The originally proposed persistent-context first-launch/update/failed-install matrix and real Android validation are not evidenced as complete; keep those as follow-up validation rather than marking the entire task done.
- **Task 2: shared traversal — in progress.** PR #163 is merged and establishes a single authored bridge-span contract for the three rope bridges and their world-side approaches. PR #164 centralizes lateral vehicle clamping in that contract. Its first engine run exposed one stale source-regex assertion that expected the removed inline implementation; the assertion was updated on the PR branch and must pass on the corrected exact head before merge. Bridge CI is not a substitute for physical phone traversal validation.
- **Cave investigation — blocked, PR #155 remains unmerged.** The latest verified browser run failed because the center cave had no clear corridor in the collision index (`tested=1419`, `blocked=722`; first reported obstruction near `x=520.689,z=540.897`, +Z). This does not prove the visible GLB has no opening; it proves the current bounds-based candidate search plus collision index cannot establish a traversable portal. Do not widen scan limits or hardcode a threshold to silence the failure. Next inspect the actual transformed GLB mesh topology and collision-sampling behavior; if the asset does not provide three suitable openings, use deliberately authored modular portal geometry/collision that matches the visible result. Each entrance, interior floor, and return spawn must be validated independently.
- **Release evidence:** PR #158, #160, #161, and #163 are merged. PR #155 is still blocked. PR #164 is awaiting corrected-head CI. No production deployment or real-device cave playtest is claimed by this status update.

## Verified cave asset inspection — 2026-12-20

- The repository GLB was retrieved and its binary glTF JSON plus mesh accessors were inspected directly. Asset blob SHA-1: `2ced018ab53f74334cbb0afbfdf77eff67381b19`.
- The scene has three parent groups, but their child render-mesh names are not three cave meshes: `Cave Rock Mountain2` contains `Cave Rock Mountain2_CaveMountain1_Merged0_LOD0_Bake_0`; `Cave Rock Mountain1` contains `Cave Rock Mountain1_RockMountain3Material_0`; `Cave Rock Mountain3` contains `Cave Rock Mountain3_RockMountain2_Merged0_LOD0_Bake_0`. A fourth separate node is the ladder. Thus the asset hierarchy itself identifies one cave-named mesh and two rock-only meshes; three parent mountain groups must not be treated as proof of three caves.
- A geometry-slice reconstruction using the same five vertical sampling levels as the runtime collision builder found candidate clear corridors for the left mesh and some side-facing corridors for the right rock, but no candidate corridor for the center rock. This is an offline diagnostic reconstruction, not a browser/runtime or visual playtest. It reinforces that the current three-cave inference is unsupported and that the current entrance solver's Z-face-only search is incomplete for at least some orientations.
- **Ruling:** preserve the existing asset as one cave landmark unless a separately verified geometry source provides more portals. Do not fabricate three transitions from the three parent groups. The next implementation should validate the one cave opening on the cave-named mesh, then decide whether the experience needs two additional intentionally authored entrances (with matching visible rock cutouts, collision, interiors, and returns) or should instead make one deeper multi-stage mystery inside the single cave.

## Review Focus

- **Stale persistent service-worker state:** a previous cache generation must not strand the game or erase unrelated app data; test installation failure and update recovery in a persistent browser context.
- **Incomplete module graph:** every local module imported by `game-v3.html` must be accounted for in cache/runtime checks.
- **Walkable/rendered mismatch:** every visible cave portal, bridge landing, trail, and secret approach must agree with collision and spawn rules.
- **Save migration:** old snapshots missing new secret flags must load safely without losing existing discoveries, cash, or progression.
- **Mobile readability/performance:** clue visibility, interaction range, frame pacing, and camera behavior must remain usable at phone-sized viewports.

---

### Task 1: Startup and asset reliability

**Files:**
- Modify: `index.html`
- Modify: `coastline-sw.js`
- Test: `tests/service-worker-cache-refresh.spec.mjs`
- Test: `tests/gameplay-watchdog.spec.*` (use the existing matching startup test file; do not invent a parallel harness)

**Interfaces:**
- The launcher opens `game-v3.html` without waiting for service-worker ownership.
- The service worker requires all local static imports used by the active game before activating a new cache generation.
- Optional assets cache independently; a single optional failure must not invalidate the required game cache.

- [ ] Add a persistent-context browser regression for first launch, repeat launch, worker update, and failed required asset installation.
- [ ] Run it and confirm the test fails on the current main behavior.
- [x] Implement non-blocking launcher navigation and fail-safe versioned cache installation (PR #158 merged).
- [x] Run automated engine/system/browser checks on the merged implementation (PR #158 CI passed).
- [ ] Complete the full persistent-context first-launch/repeat-launch/update/required-install-failure matrix and real Android profile validation.

### Task 2: Shared traversal and world truth

**Files:**
- Modify: `world-model.js`
- Modify: `coastline-island-regions.js`
- Modify: `coastline-world-transitions.js`
- Modify: `coastline-wildlife-assets.js`
- Modify: `game-v3.html` only through a narrow adapter
- Test: existing world-model, cave, bridge, transition, and gameplay specs

**Interfaces:**
- Reuse `createWorldModel(options)` and its existing `groundY`, `inBounds`, `regionAt`, and `isRoadCorridor` APIs.
- Reuse `isCoastlineCaveThreshold({ worldId, mode, x, z, threshold })`.
- Reuse `createWorldRootRegistry({ THREE, scene })` and `createCoastlineWorldTransitions(...)`.

- [ ] Add failing tests for walkable corridors at all authored cave portals and both sides of each transition.
- [x] Add and merge shared bridge-span/walkability contracts with focused coverage for all three bridge spans and both world-side approaches (PR #163).
- [ ] Centralize bridge vehicle clamping through the shared contract (PR #164; corrected-head CI pending).
- [ ] Validate visible bridge/path geometry, collision clearance, and return spawns in browser scenarios and on a phone; do not infer physical traversal from unit tests alone.
- [ ] Finish cave/transition parity and confirm no building, road, bridge, or island collision regression.

### Task 3: Secret progression as pure data

**Files:**
- Create: `coastline-secret-graph.js`
- Modify: `replayability-engine.js` only if the current memory/mystery APIs cannot express the needed state
- Test: `tests/coastline-secret-graph.spec.mjs`
- Test: `tests/replayability-engine.spec.mjs`

**Interfaces:**
- Consume authored secret definitions with stable IDs, stages, clue text, valid regions, prerequisites, and payoff flags.
- Build on `createWorldMemory(initial)`, `advanceMystery(mystery, completedStageIds)`, and serializable `snapshot()`.
- Progress only after an explicit validated player action; merely offering a clue or spawning an encounter must not mark it complete.

- [ ] Write tests for stage ordering, prerequisites, invalid actions, duplicate actions, deterministic IDs, and snapshot/restore.
- [ ] Run the new test and observe expected failures.
- [ ] Implement the smallest pure module with no Three.js or browser dependencies.
- [ ] Run `npm run test:systems` and `npm run test:engine`.

### Task 4: First signature mystery and Field Notes integration

**Files:**
- Modify: `game-v3.html` through the smallest interaction adapter
- Modify: `coastline-discovery-engine.js` only if a new placement contract is required
- Test: `tests/coastline-discovery-gameplay.spec.cjs`
- Test: new focused mystery gameplay spec if the existing spec cannot express the chain

**Interfaces:**
- Use the pure secret progression API from Task 3.
- Use current world-memory persistence and Field Notes conventions.
- Keep undiscovered entries absent from the notebook and map.

- [ ] Choose one existing mystery seed as the first playable chain; prefer a coastal/creek route with a visible environmental signal.
- [ ] Write failing browser tests for clue discovery, correct stage order, wrong-action safety, final payoff, and save/reload.
- [ ] Integrate authored clue props, audio/visual signals, and one clear final payoff.
- [ ] Run the complete discovery and gameplay suites.
- [ ] Playtest on Android for clue readability and interaction range.

### Task 5: Hidden routes and cave exploration

**Files:**
- Modify: `coastline-world-transitions.js`
- Modify: `coastline-island-regions.js`
- Modify: `game-v3.html` only for authored world presentation/interactions
- Test: cave GLB hierarchy, entrance corridor, transition, and gameplay tests

**Interfaces:**
- Use explicit world IDs and transition IDs from the current transition manager.
- Derive portal dimensions and normals from transformed authored geometry when GLB geometry is the source.
- Keep the collision contract and CTM spawn/return contract in the same tested world-space frame.

- [ ] Inspect the authored GLB hierarchy and prove each proposed entrance has actual open geometry; PR #155's ancestor-name resolution is not sufficient evidence of an open portal.
- [ ] Explain and fix the center-entrance collision-index failure from the latest browser run before re-enabling any cave transition.
- [ ] Decide whether to duplicate/author openings or adopt verified CC0 entrance assets; review the pixel-textured 3DAssets kit against Coastline's art direction before use.
- [ ] Validate each of the three cave entrances independently with walkable approach corridors.
- [ ] Validate each cave interior floor and every exit/return spawn.
- [ ] Build all interior corridors from actual open modular geometry or collision volumes that match visible walls; no threshold may be inferred from a mountain bounding box alone.
- [ ] Add one optional branch or shortcut that rewards exploration rather than a marker.
- [ ] Run all cave, bridge, transition, and gameplay tests.
- [ ] Keep the feature unmerged until a human phone playtest confirms the route feels physically accessible.

### Task 6: Sparse living-world clues and encounters

**Files:**
- Modify: `replayability-engine.js`
- Modify: `living-world.js`
- Modify: `game-v3.html` through a bounded scheduler/adapter
- Test: `tests/replayability-engine.spec.mjs`, `tests/npc-agency-engine.spec.mjs`, and focused browser tests

**Interfaces:**
- Reuse `createEncounterDirector({ seed, templates })` and `createWorldMemory(initial)`.
- Evaluate on a bounded cadence or on world events, never as per-frame narrative generation.
- Keep cooldowns, quiet intervals, and contextual eligibility deterministic.

- [ ] Add tests for context, rarity, cooldowns, no-repeat rules, and quiet intervals.
- [ ] Implement one authored rumor or rare encounter that can point toward the existing mystery without revealing its answer.
- [ ] Verify NPC/world state remains bounded and reproducible.

### Task 7: Visual, audio, and mobile polish

**Files:**
- Modify: focused visual modules and authored content only after the gameplay slice is stable.
- Test: existing graphics guard, browser smoke, and visual scenario tests where available.

- [ ] Improve landmark silhouettes, clue lighting, shoreline/rock formations, and route readability within the current graphic-novel art direction.
- [ ] Add only original or license-verified audio/visual assets; prefer existing tools and procedural effects.
- [ ] Keep low-power fallbacks and profile draw calls, triangles, frame times, and memory.
- [ ] Run the full `npm test` suite and a real Android playtest before release review.

## Release gate

A milestone is ready to merge/release under the owner's standing authorization only when tests pass on the exact PR head, the diff is reviewed, the preview is available, saved progress is preserved, and any required phone playtest is explicitly marked complete or outstanding. Passing CI alone is not sufficient when a milestone's acceptance criteria require real-device validation.

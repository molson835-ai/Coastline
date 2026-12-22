# Cherry World Observation Adapters Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Connect Cherry's existing persistent memory to verified wildlife encounters, resident conversations, landmark discoveries, and meaningful environmental transitions.

**Architecture:** Add a small deterministic observation adapter that normalizes and deduplicates real gameplay events, then route only confirmed interactions through the existing `recordCherryObservation` persistence boundary. Keep gameplay state authoritative and observation sampling throttled.

**Tech Stack:** Existing browser JavaScript ES modules, Node built-in test runner, Playwright, Three.js already used by Coastline.

**Spec:** `docs/superpowers/specs/2026-12-22-cherry-world-observation-adapters-design.md`

## Global Constraints
- No new dependencies, network/model calls, paid services, or cross-device sync.
- Cherry remains one persistent local-browser resident.
- Observation records are evidence-backed, bounded, and duplicate-safe.
- No per-frame observer work and no Cherry authority over game state.
- Existing discovery and secret completion logic remains authoritative.

## Review Focus
- Repeated proximity checks for one animal must not flood memories or journal.
- A vehicle-mounted player must not record an on-foot wildlife encounter.
- NPC interactions must not record when the player is merely nearby.
- Weather/daylight transitions must not create duplicate entries on reload or every frame.
- Missing/inactive-world wildlife references must be ignored safely.

---

### Task 1: Deterministic Cherry observation adapter

**Files:**
- Create: `cherry-world-observations.js`
- Create: `tests/cherry-world-observations.spec.mjs`
- Modify: `package.json`

**Interfaces:**
- Export `createCherryWorldObservations({ recordObservation, minWildlifeDistance = 8 })`.
- Methods: `wildlife({ id, kind, location, distance, mode })`, `conversation({ id, name, location })`, `landmark({ id, title, location, secret = false })`, and `environment({ id, weather, phase, location })`.
- Each method returns the observation callback's result or an ignored result; stable event IDs are namespaced by source.

- [ ] Write tests proving valid wildlife observations require on-foot mode and distance within the configured threshold, repeated same IDs are ignored, conversations and landmarks are explicit events, environment observations require a meaningful weather/phase value, and callback is not invoked for invalid inputs.
- [ ] Run `node --test tests/cherry-world-observations.spec.mjs`; expected initial failure because module does not exist.
- [ ] Implement the smallest adapter satisfying those tests. Keep deduplication delegated to the existing companion engine and never retain unbounded event state in the adapter.
- [ ] Run the focused test and `npm run test:systems`; expected all pass.
- [ ] Commit adapter, tests, and package script change.

### Task 2: Connect real Coastline gameplay events

**Files:**
- Modify: `game-v3.html`
- Modify: `cherry-companion-engine.js`
- Modify: `tests/cherry-companion.spec.cjs`
- Modify: `tests/cherry-companion-engine.spec.mjs`

**Interfaces:**
- Import and instantiate the adapter using the existing `recordCherryObservation` function.
- Wildlife: sample the nearest animal in the active world on a throttled interval, only while walking and within the adapter threshold.
- Conversations: record only in the existing `nearbyPerson` interaction branch.
- Landmarks: retain existing confirmed discovery/secret events; classify non-secret confirmed discoveries as landmark visits without adding proximity-only records.
- Environment: record weather/daylight phase transitions, not continuous frame state.
- Add bounded personality responses for the distinct conversation/landmark/environment event types only if they are not already represented by existing types.

- [ ] Add tests for new event-type personality deltas and duplicate persistence.
- [ ] Run focused tests and verify they fail before implementation.
- [ ] Wire the adapter to the four confirmed event boundaries without changing authoritative gameplay behavior.
- [ ] Extend the Cherry browser test to verify a real resident interaction records one conversation and that repeated interaction does not duplicate it.
- [ ] Run `npm run test:systems` and the focused Playwright companion test; expected pass.
- [ ] Commit the integration.

### Task 3: Final verification and review

- [ ] Run engine, system, gameplay browser, graphics, and HTML5 package checks.
- [ ] Review the full diff against the design spec, including performance and duplicate-event paths.
- [ ] Open a draft PR and report exact test/deployment status. Do not merge or deploy this next slice until checks are green.

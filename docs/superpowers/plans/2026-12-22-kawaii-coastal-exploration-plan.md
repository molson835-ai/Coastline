# Shellwater Village — Implementation Plan

Tracking issue: #189
Design: docs/superpowers/specs/2026-12-22-kawaii-coastal-exploration-design.md
Branch: feat/kawaii-coastal-district-foundation

## Guardrails
- Work in small commits on a feature branch.
- Keep the existing production city and saves untouched until the slice is accepted.
- Reuse existing Three.js, toon materials, world transitions, discovery and secret systems.
- No new dependencies, paid services, subscriptions, third-party runtime assets, or backend.
- Cherry's existing companion loop remains intact; her island/portal is a later feature.
- Do not claim visual/device validation without screenshots or a real device test.

## Phase 1 — Deterministic district contract
- [x] Add a pure layout manifest for Shellwater Village.
- [x] Define palette, bounds, connected pedestrian route graph, building footprints, and discovery pockets.
- [x] Add deterministic transform and structural validation functions.
- [ ] Add focused unit tests to the engine suite and verify on CI.

## Phase 2 — Reversible rendered prototype
- [x] Audit current scene ownership, building construction, player collision, camera/spawn, and scene separation.
- [x] Add a dedicated, reversible preview entry point that renders the village from the manifest.
- [x] Use original procedural chunky geometry, nearest-neighbor pixel textures, and existing toon material helpers; no external assets.
- [x] Include one enterable 3D cafe interior and simple discovery interactions.
- [x] Add mobile touch controls, camera framing, and a low-power renderer path.
- [ ] Add browser test hooks and capture/review desktop/mobile screenshots (test hooks added; screenshots still pending).

## Phase 3 — Exploration gameplay
- [ ] Connect discovery pockets to existing discovery/secret graph adapters.
- [ ] Ensure foot-only triggers, clue visibility, interaction range, and no spoiler HUD markers.
- [ ] Add one fair clue chain and one hidden traversal payoff.
- [ ] Confirm Cherry records only verified events and still follows/answers the player normally.

## Phase 4 — Quality and release
- [ ] Run focused unit tests, engine/system tests, gameplay browser shards, graphics quality, Babylon smoke, HTML5 package build/smoke, and service-worker cache checks.
- [ ] Review screenshots at phone and desktop sizes.
- [ ] Confirm route geometry and collision/spawn parity.
- [ ] Merge and deploy only after all applicable checks pass.
- [ ] Expand the same art/layout system to other districts only after owner review of the playable slice.

## Phase 5 — Later world evolution
- [ ] Rework additional districts as compact walkable neighborhoods.
- [ ] Make driving optional rather than map-scale-defining.
- [ ] Build Cherry's personal island as a quest-unlocked destination, preserving companion mode and allowing autonomous island activity when she is not needed by the player.

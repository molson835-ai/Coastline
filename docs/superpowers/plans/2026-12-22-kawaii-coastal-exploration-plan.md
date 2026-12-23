# Kawaii Coastline — Integrated Implementation Plan

Tracking issue: #189
Design: docs/superpowers/specs/2026-12-22-kawaii-coastal-exploration-design.md
Branch: feat/kawaii-coastal-district-foundation
PR: #190 (draft; do not merge before owner review)

## Guardrails
- Preserve the existing Coastline world, landscape renderer, player, camera, movement, collisions, vehicles, interiors, Cherry, save data, and transitions.
- Kawaii styling belongs primarily to buildings and small environmental details; do not replace the terrain or world with the standalone prototype.
- Reuse existing Three.js, retro-comic materials, discovery and secret graph systems.
- No new dependencies, paid services, subscriptions, third-party runtime assets, or backend.
- Keep production untouched until owner review.
- Do not claim browser/device validation without evidence.

## Phase 1 — Shared deterministic style data
- [x] Define the shared kawaii palette.
- [x] Add deterministic building style selection.
- [x] Add style-selection regression coverage.
- [ ] Run focused engine tests and verify on CI.

## Phase 2 — Integrate architecture into the real Coastline world
- [x] Reuse the existing live building generator rather than a separate player/world implementation.
- [x] Apply pastel facades, rounded roof caps, roof ornaments, and flower-box details to low-rise buildings.
- [x] Preserve building footprints, doors, interiors, collision records, and interaction systems.
- [x] Keep the existing player asset, camera, heading rotation, terrain, roads, and retro-comic renderer.
- [x] Bump service-worker cache to v79.
- [ ] Capture and inspect current game screenshots on desktop and Android.
- [ ] Tune roof silhouette and decoration density from visual review.

## Phase 3 — Functional exploration
- [x] Add a three-stage Shellwater mystery to the existing secret graph.
- [x] Add staged bell, shell-mosaic, and courtyard discovery entries.
- [x] Add authored 3D bell and mosaic clue props to the live game.
- [x] Add tests for stage gating, action validation, and persistence.
- [ ] Add a physical hidden traversal/interior payoff for the final courtyard flag.
- [ ] Verify in-game clue visibility, foot interaction, Field Notes, and Cherry observation behavior.

## Phase 4 — Quality and review
- [ ] Run the complete engine and system test suites.
- [ ] Run gameplay browser-smoke tests on the latest head.
- [ ] Inspect Vercel preview and browser console for runtime errors.
- [ ] Review phone and desktop screenshots; tune mobile performance.
- [ ] Confirm package and service-worker parity.
- [ ] Obtain owner approval before merge or production deployment.

## Phase 5 — Later world evolution
- [ ] Extend the approved kawaii architecture language to additional districts.
- [ ] Add more hidden lanes, interiors, environmental puzzles, and secret payoffs.
- [ ] Build Cherry's personal island as a quest-unlocked destination, preserving companion mode and allowing autonomous island activity when she is not needed by the player.

## Phase 6 — Compact city and purposeful travel

- [x] Define a compact 480-unit city road grid with explicit destination metadata.
- [x] Bound each of the ten city streets to the outer block corners.
- [x] Keep the Residential Island bridge approach as the only long city-exit road and identify its destination.
- [x] Remove regional roads that terminate at blocked map edges; retain only Monocacy Creek Road to the active Creekside Overlook exploration area.
- [x] Remove the inactive decorative rail corridor to reduce unnecessary geometry and draw calls.
- [x] Move traffic, pedestrians, street lights, signals, parking, and rideable vehicles into the compact city footprint.
- [x] Move the twelve retained functional buildings into the compact city footprint.
- [x] Rebuild sidewalks, curbs, drains, parking pads, and markings around the new block spacing.
- [x] Add road-network engine tests and browser acceptance assertions.
- [x] Bump the service-worker cache and include the new road-network module in the required core.
- [ ] Verify the complete engine/system/browser test suites and preview runtime.
- [ ] Review road flow and city entrance/exit visibility on Android and desktop.
- [ ] Confirm that future expansion uses separate playable islands/districts with dense purpose-built content rather than enlarging the core city.

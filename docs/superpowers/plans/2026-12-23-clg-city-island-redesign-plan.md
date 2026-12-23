# CLG City Island Redesign — Implementation Plan

Tracking issue: #193
Branch: feat/clg-city-island-landscape
Design: docs/superpowers/specs/2026-12-23-coastline-landscape-generation.md

## Phase 1 — Deterministic landform foundation
- [x] Define CLG as a reusable Coastline environment-generation approach.
- [x] Add deterministic irregular City Island radius and terrain profile.
- [x] Keep the urban core level while sculpting outer hills.
- [x] Add beach slope and a lower underwater terrain shelf.
- [x] Add unit coverage for radius, terrain, shoreline, and invalid inputs.

## Phase 2 — Live City Island integration
- [x] Apply CLG height and vertex-color sampling to the live terrain mesh.
- [x] Use the same terrain mesh sampler for gameplay grounding.
- [x] Replace square map-edge collision with the CLG island/beach boundary.
- [x] Add an ocean plane and instanced shoreline rock dressing.
- [x] Filter trees and ground cover to the actual island footprint.
- [x] Add instanced kawaii flower clusters.
- [x] Remove detached outer grass mounds.

## Phase 3 — Bridge and navigation fit
- [x] Move the City bridge landing to the compact island's north edge.
- [x] Shorten the City bridge approach road.
- [x] Widen bridge decks to 9.5 units.
- [x] Widen island bridge-mouth openings and flare the City approach to 16 units.
- [x] Update movement/collision and bridge regression expectations.

## Phase 4 — Delivery and validation
- [x] Add CLG module to offline service-worker cache and required core.
- [x] Add CLG module to the downloadable HTML5 package.
- [x] Add unit and live browser diagnostics for land, beach, shoreline, and flowers.
- [ ] Run full engine, systems, browser, graphics, and HTML5 package workflows.
- [ ] Inspect an exact-head preview on desktop and Android.
- [ ] Tune the visual result based on owner review before expanding CLG to other islands.

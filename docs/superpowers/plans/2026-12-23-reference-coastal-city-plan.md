# Reference Coastal City Buildout Plan

> **For agentic workers:** Execute this plan task-by-task with test-first changes.

**Goal:** Add the missing visual landmarks from the supplied coastal-town reference to Coastline's existing playable city without replacing its world, controls, or gameplay systems.

**Architecture:** Add one small Three.js landmark module consumed by the existing `game-v3.html` scene. Keep landmark layout/collision data deterministic and renderer-independent; retain existing city roads, building interiors, transition systems, and player controller.

**Tech Stack:** Existing Three.js runtime, ES modules, Node test runner, GitHub Actions.

**Spec:** `docs/superpowers/specs/2026-12-22-kawaii-coastal-exploration-design.md`

## Global Constraints
- Preserve existing Coastline terrain, controls, camera, movement, vehicles, horses, interiors, Cherry, discoveries, and transitions.
- Do not change the city road grid or bridge route geometry without verified evidence and regression tests.
- No dependencies, paid services, paid assets, or external runtime services.
- No production deployment or merge before owner review.
- Keep all new landmarks clear of road corridors and functional building footprints.
- Keep mobile geometry modest and deterministic.

## Review Focus
- Bridge approach remains unobstructed from the coastal deck to central avenue.
- Fountain and lighthouse collision footprints do not trap the player or vehicles.
- Waterfall path reaches the existing north-side road edge without gaps.
- New meshes remain inside the active City scene and do not alter other world roots.
- Offline service-worker and itch package include the new runtime module.

---

### Task 1: Landmark layout and collision contract
- [x] Add deterministic landmark roster and bridge clearance metadata.
- [x] Add regression coverage for required landmarks and road/building clearance.
- [ ] Run focused Node tests and verify expected results.

### Task 2: Live-world landmark geometry
- [x] Add lighthouse, fountain plaza, heart-shaped flower garden, and waterfall/cave geometry.
- [x] Integrate into the existing City scene.
- [x] Add solid collider checks to the existing city collision gate.
- [ ] Verify in browser that the scene renders and the player can traverse the path.

### Task 3: Packaging and review
- [x] Add the module to service-worker core and bump cache version.
- [x] Add the module to itch package file list.
- [x] Add the focused test to the engine test command.
- [ ] Run full CI and inspect exact-head preview.
- [ ] Owner reviews bridge landing, city appearance, and mobile controls before merge/deploy.
